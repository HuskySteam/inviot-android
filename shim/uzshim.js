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

    // Requests to http(s) addresses are carried out by the native side, which
    // is not bound by the browser's cross-origin and local-network rules and can
    // reach the inverter's hotspot over Wi-Fi while mobile data is on. Requests
    // for bundled files still use the browser's own XMLHttpRequest.
    // Requests go through the phone's own browser engine, exactly as in the
    // original app. Sending them from native code instead (builds m3 to m6)
    // broke the inverter's Wi-Fi setup, so installHttp() below is not used.
    if (w.XMLHttpRequest) { logRequests(); }

    function logRequests() {
        var X = w.XMLHttpRequest.prototype, open = X.open, send = X.send;
        X.open = function (method, url) {
            try {
                var t = new URL(String(url), location.href);
                this.__uzReq = /^https?:$/.test(t.protocol) ? { m: String(method).toUpperCase(), t: t } : null;
            } catch (e) { this.__uzReq = null; }
            return open.apply(this, arguments);
        };
        X.send = function () {
            var x = this, r = x.__uzReq, began = Date.now();
            if (r && uz.log) {
                x.addEventListener('loadend', function () {
                    try {
                        var h = r.t.hostname;
                        var local = /^(192.168.|10.|169.254.|172.(1[6-9]|2d|3[01]).)/.test(h);
                        var line = r.m + ' ' + r.t.origin + r.t.pathname + ' -> ' + (x.status || 'FAILED') +
                            ', ' + (Date.now() - began) + ' ms';
                        // What the inverter answered helps with faults; cloud answers hold account data.
                        if (local && x.status) {
                            var text = '';
                            try { text = String(x.responseText || ''); } catch (e) {}
                            line += ': ' + (text.length > 200 ? text.substring(0, 200) + '...' : text);
                        }
                        uz.log(line);
                    } catch (e) {}
                });
            }
            return send.apply(this, arguments);
        };
    }


    function installHttp() {
        var RealXHR = w.XMLHttpRequest;
        var pending = {}, seq = 0;
        var EVENTS = ['readystatechange', 'loadstart', 'progress', 'load', 'error', 'timeout', 'abort', 'loadend'];

        w.__uzHttpDone = function (id, result) {
            var x = pending[id];
            if (x) { delete pending[id]; x._done(result); }
        };

        function XHR() {
            this._real = null;      // set when the request is for a bundled file
            this._native = false;
            this._state = 0;
            this._res = null;
            this._req = null;
            this._sent = false;
            this._timer = null;
            this._on = {};          // onload, onerror, ... as assigned by the page
            this._listeners = {};
            this._props = { responseType: '', withCredentials: false, timeout: 0 };
            this.upload = {};
        }
        var P = XHR.prototype;
        ['UNSENT', 'OPENED', 'HEADERS_RECEIVED', 'LOADING', 'DONE'].forEach(function (n, i) { XHR[n] = P[n] = i; });

        EVENTS.forEach(function (type) {
            Object.defineProperty(P, 'on' + type, {
                get: function () { return this._on[type] || null; },
                set: function (fn) { this._on[type] = fn; }
            });
        });
        Object.keys({ responseType: 1, withCredentials: 1, timeout: 1 }).forEach(function (name) {
            Object.defineProperty(P, name, {
                get: function () { return this._props[name]; },
                set: function (v) {
                    this._props[name] = v;
                    if (this._real) { try { this._real[name] = v; } catch (e) {} }
                }
            });
        });
        function reader(name, fn) {
            Object.defineProperty(P, name, {
                get: function () { return this._real ? this._real[name] : fn.call(this); }
            });
        }
        reader('readyState', function () { return this._state; });
        reader('status', function () { return this._res ? this._res.status : 0; });
        reader('statusText', function () { return this._res ? (this._res.statusText || '') : ''; });
        reader('responseURL', function () { return this._req ? this._req.url : ''; });
        reader('responseXML', function () { return null; });
        reader('responseText', function () {
            return (this._state === 4 && this._res) ? (this._res.body || '') : '';
        });
        reader('response', function () {
            var text = (this._state === 4 && this._res) ? (this._res.body || '') : '';
            if (this._props.responseType === 'json') {
                try { return JSON.parse(text); } catch (e) { return null; }
            }
            return text;
        });

        P._fire = function (type, ev) {
            ev = ev || { type: type, target: this, currentTarget: this };
            var fn = this._on[type];
            if (typeof fn === 'function') { fn.call(this, ev); }
            (this._listeners[type] || []).slice().forEach(function (l) { l.call(this, ev); }, this);
        };
        P.addEventListener = function (type, fn) {
            (this._listeners[type] = this._listeners[type] || []).push(fn);
        };
        P.removeEventListener = function (type, fn) {
            var list = this._listeners[type] || [], i = list.indexOf(fn);
            if (i >= 0) { list.splice(i, 1); }
        };
        P._setState = function (n) { this._state = n; this._fire('readystatechange'); };

        P.open = function (method, url, async, user, password) {
            var target = new URL(String(url), location.href);
            if (target.protocol !== 'http:' && target.protocol !== 'https:') {
                var self = this, real = this._real = new RealXHR();
                this._native = false;
                EVENTS.forEach(function (type) {
                    real.addEventListener(type, function (ev) { self._fire(type, ev); });
                });
                real.open(method, url, async !== false, user, password);
                for (var k in this._props) {
                    if (this._props[k]) { try { real[k] = this._props[k]; } catch (e) {} }
                }
                return;
            }
            this._real = null;
            this._native = true;
            this._res = null;
            this._sent = false;
            this._req = { method: String(method || 'GET').toUpperCase(), url: target.href, async: async !== false, headers: {} };
            this._setState(1);
        };
        P.setRequestHeader = function (name, value) {
            if (this._real) { return this._real.setRequestHeader(name, value); }
            if (!this._req) { throw new Error('InvalidStateError'); }
            var h = this._req.headers;
            h[name] = (name in h) ? h[name] + ', ' + value : String(value);
        };
        P.overrideMimeType = function (mime) {
            if (this._real) { this._real.overrideMimeType(mime); }
        };
        P.send = function (body) {
            if (this._real) { return this._real.send(body); }
            if (!this._req || this._sent) { throw new Error('InvalidStateError'); }
            this._sent = true;
            var r = this._req, self = this;
            var data = (body === undefined || body === null) ? null : String(body);
            var limit = Number(this._props.timeout) || 0;
            if (!r.async) {
                this._done(JSON.parse(uz.httpSync(r.method, r.url, JSON.stringify(r.headers), data, limit)));
                return;
            }
            var id = ++seq;
            this._id = id;
            pending[id] = this;
            this._fire('loadstart');
            uz.http(id, r.method, r.url, JSON.stringify(r.headers), data, limit);
            if (limit > 0) {
                // The native side stops at the same limit; this is the backstop.
                this._timer = setTimeout(function () {
                    if (pending[id]) { delete pending[id]; self._done({ status: 0, timedOut: true }); }
                }, limit + 1500);
            }
        };
        P._done = function (result) {
            if (this._timer) { clearTimeout(this._timer); this._timer = null; }
            this._res = result || { status: 0 };
            var ok = this._res.status > 0;
            if (ok) { this._setState(2); this._setState(3); }
            this._setState(4);
            this._fire(ok ? 'load' : (this._res.timedOut ? 'timeout' : 'error'));
            this._fire('loadend');
        };
        P.abort = function () {
            if (this._real) { return this._real.abort(); }
            if (this._timer) { clearTimeout(this._timer); this._timer = null; }
            var live = this._sent && this._state !== 4;
            if (this._id) { delete pending[this._id]; }
            this._res = null;
            this._sent = false;
            if (live) {
                this._setState(4);
                this._fire('abort');
                this._fire('loadend');
            }
            this._state = 0;
        };
        P.getAllResponseHeaders = function () {
            if (this._real) { return this._real.getAllResponseHeaders(); }
            return this._res ? (this._res.headers || '') : '';
        };
        P.getResponseHeader = function (name) {
            if (this._real) { return this._real.getResponseHeader(name); }
            var want = String(name).toLowerCase() + ':', found = [];
            this.getAllResponseHeaders().split('\r\n').forEach(function (line) {
                if (line.toLowerCase().indexOf(want) === 0) { found.push(line.slice(want.length).trim()); }
            });
            return found.length ? found.join(', ') : null;
        };

        w.XMLHttpRequest = XHR;
    }

    // Usage log: what was tapped and what messages the app showed. Typed text
    // is never recorded, only the label of the thing that was tapped.
    if (uz.log) {
        var note = function (msg) { try { uz.log(String(msg)); } catch (e) {} };
        document.addEventListener('click', function (e) {
            var el = e.target, hops = 0;
            while (el && el.nodeType === 1 && hops++ < 4 && !el.onclick && !el.getAttribute('onclick') &&
                    !/^(A|BUTTON|INPUT|LI|SELECT)$/.test(el.tagName)) {
                el = el.parentNode;
            }
            if (!el || el.nodeType !== 1) { el = e.target; }
            var label = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
                ? (el.type || el.tagName.toLowerCase()) + (el.id ? '#' + el.id : '')
                : (el.innerText || el.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
            var call = (el.getAttribute && el.getAttribute('onclick')) || '';
            note('tap ' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
                (label ? ' "' + label + '"' : '') + (call ? ' -> ' + call.slice(0, 60) : ''));
        }, true);
        w.addEventListener('load', function () {
            // Messages shown through the app's pop-up library.
            if (w.layer && typeof w.layer.msg === 'function') {
                var msg = w.layer.msg;
                w.layer.msg = function (text) { note('message "' + text + '"'); return msg.apply(this, arguments); };
            }
        });
        w.addEventListener('unhandledrejection', function (e) { note('error ' + (e.reason && e.reason.message || e.reason)); });
    }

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
