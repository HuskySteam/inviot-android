/*
 * Stand-in for the APICloud engine's `api` object.
 * The build puts this file in front of script/api.js, so every page gets it
 * before its own scripts run. The native side is the `__uz` bridge object
 * (see MainActivity.java). Only the calls this app uses are covered.
 */
(function (w) {
    if (w.api || !w.__uz) { return; }
    var uz = w.__uz;
    var env = JSON.parse(uz.env());
    var noop = function () {};

    // $api keeps its data in os.localStorage() on Android. Back it with the
    // native store so every window and frame sees the same values at once.
    var store = {
        getItem: function (k) { var v = uz.lsGet(String(k)); return (v === undefined || v === null) ? null : v; },
        setItem: function (k, v) { uz.lsSet(String(k), String(v)); },
        removeItem: function (k) { uz.lsRemove(String(k)); },
        clear: function () { uz.lsClear(); }
    };
    w.os = w.os || {};
    w.os.localStorage = function () { return store; };

    // The app only picks a language when the phone is set to Chinese or
    // English, and breaks on any other. Fall back to English.
    if (!store.getItem('language') && !/zh/i.test(navigator.language || '')) {
        store.setItem('language', 'obj-' + JSON.stringify({ lei: true, name: 'english' }));
    }

    function abs(url) { return new URL(String(url), location.href).href; }
    function str(v) { return (v === undefined || v === null) ? '' : String(v); }
    function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : -1; }

    var api = {
        version: '1.3.0',
        appVersion: env.appVersion,
        systemType: 'android',
        systemVersion: env.systemVersion,
        deviceId: env.deviceId,
        deviceModel: env.deviceModel,
        deviceName: env.deviceName,
        winName: env.winName,
        frameName: env.frameName,
        pageParam: env.pageParam || {},
        statusBarAppearance: false,
        fullScreen: false,
        // The native shell already keeps pages clear of the status bar,
        // cut-outs and the navigation bar.
        safeArea: { top: 0, left: 0, bottom: 0, right: 0 },

        parseTapmode: noop,
        setStatusBarStyle: noop,
        installApp: noop,
        openApp: noop,

        openWin: function (o) {
            o = o || {};
            uz.openWin(str(o.name), abs(o.url), JSON.stringify(o.pageParam || {}));
        },
        closeWin: function (o) { uz.closeWin(str(o && o.name)); },
        openFrame: function (o) {
            o = o || {};
            var r = o.rect || {};
            uz.openFrame(str(o.name), abs(o.url), num(r.x) < 0 ? 0 : r.x, num(r.y) < 0 ? 0 : r.y,
                num(r.w), num(r.h), JSON.stringify(o.pageParam || {}));
        },
        closeFrame: function (o) { uz.closeFrame(str(o && o.name)); },
        showProgress: function (o) {
            o = o || {};
            uz.showProgress(str(o.title), str(o.text), o.modal !== false);
        },
        hideProgress: function () { uz.hideProgress(); },
        rebootApp: function () { uz.rebootApp(); },
        toast: function (o) { uz.toast(str(o && o.msg)); },
        alert: function (o, cb) {
            w.alert(str(o && o.msg));
            if (cb) { cb({ buttonIndex: 1 }); }
        },
        confirm: function (o, cb) {
            var ok = w.confirm(str(o && o.msg));
            if (cb) { cb({ buttonIndex: ok ? 2 : 1 }); }
        },
        // The built-in updater would fetch the vendor's old APK, which
        // cannot replace this build. Report failure instead.
        download: function (o, cb) {
            uz.hideProgress();
            if (cb) { cb({ state: 2 }, { msg: 'download is not available in this build' }); }
        },

        addEventListener: function (o, cb) {
            if (!o || !cb) { return; }
            if (o.name === 'scrolltobottom') {
                var gap = (o.extra && o.extra.threshold) || 0;
                var atBottom = false;
                w.addEventListener('scroll', function () {
                    var el = document.scrollingElement || document.documentElement;
                    var hit = el.scrollTop + w.innerHeight >= el.scrollHeight - gap - 1;
                    if (hit && !atBottom) { cb({}, null); }
                    atBottom = hit;
                }, { passive: true });
            }
        },

        setRefreshHeaderInfo: function (o, cb) { pull.setup(o || {}, cb); },
        refreshHeaderLoadDone: function () { pull.done(); },
        refreshHeaderLoading: function () { pull.start(); }
    };
    api.closeframe = api.closeFrame;

    function live(name, fn) { Object.defineProperty(api, name, { get: fn, enumerable: true }); }
    live('winWidth', function () { return uz.winW(); });
    live('winHeight', function () { return uz.winH(); });
    live('frameWidth', function () { return env.frameName ? w.innerWidth : 0; });
    live('frameHeight', function () { return env.frameName ? w.innerHeight : 0; });
    live('connectionType', function () { return uz.connType(); });

    // Pull-to-refresh header.
    var pull = (function () {
        var TRIGGER = 56, MAX = 90;
        var bar, opts = {}, onPull, startY = null, height = 0, busy = false;

        function top() {
            var el = document.scrollingElement || document.documentElement;
            return el.scrollTop || 0;
        }
        function show(h, text, animate) {
            height = h;
            bar.style.transition = animate ? 'height .2s' : 'none';
            bar.style.height = h + 'px';
            if (text !== undefined) { bar.textContent = text; }
        }
        function setup(o, cb) {
            opts = o;
            onPull = cb;
            if (bar || o.visible === false) { return; }
            bar = document.createElement('div');
            bar.style.cssText = 'position:fixed;left:0;right:0;top:0;height:0;overflow:hidden;z-index:2147483000;' +
                'text-align:center;font-size:14px;line-height:' + TRIGGER + 'px;';
            bar.style.background = o.bgColor || '#ccc';
            bar.style.color = o.textColor || '#fff';
            (document.body || document.documentElement).appendChild(bar);

            document.addEventListener('touchstart', function (e) {
                startY = (!busy && top() <= 0 && e.touches.length === 1) ? e.touches[0].clientY : null;
            }, { passive: true });
            document.addEventListener('touchmove', function (e) {
                if (startY === null) { return; }
                var d = (e.touches[0].clientY - startY) / 2;
                if (d <= 0 || top() > 0) { if (height) { show(0); } return; }
                show(Math.min(d, MAX), d >= TRIGGER ? (opts.textUp || '') : (opts.textDown || ''));
            }, { passive: true });
            var end = function () {
                if (startY === null) { return; }
                startY = null;
                if (height >= TRIGGER) { start(); } else { show(0, undefined, true); }
            };
            document.addEventListener('touchend', end, { passive: true });
            document.addEventListener('touchcancel', end, { passive: true });
        }
        function start() {
            if (!bar || busy) { return; }
            busy = true;
            show(TRIGGER, opts.textLoading || '...', true);
            if (onPull) { onPull({}, null); }
        }
        function done() {
            busy = false;
            if (bar) { show(0, undefined, true); }
        }
        return { setup: setup, start: start, done: done };
    })();

    w.api = api;

    // The engine calls apiready() once the page has loaded.
    var fired = false;
    function ready() {
        if (fired) { return; }
        fired = true;
        setTimeout(function () {
            // Skip the vendor's self-update prompt (see api.download above).
            if (typeof w.isupdate === 'function') { w.isupdate = noop; }
            if (typeof w.apiready === 'function') { w.apiready(); }
        }, 0);
    }
    if (document.readyState === 'complete') { ready(); } else { w.addEventListener('load', ready); }
})(window);
