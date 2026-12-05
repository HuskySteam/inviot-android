# InvIoT for current Android

An unofficial rebuild of the InvIoT PV Cloud inverter monitoring app
(invertercloud.com, 2021) so that it runs on current Android phones.

The original app ships only a 32-bit native library and cannot run on
64-bit-only phones. This build keeps the original screens (`widget/`) and
replaces the old APICloud engine with a small native shell
(`src/`) and a compatibility script (`shim/uzshim.js`). It has no native code,
targets Android 16 and needs Android 7 or newer.

## Install

Download `InvIoT.apk` from the Releases page on the phone and open it. Android
will ask to allow installing from the browser the first time.

It installs next to the original app, under its own name
(`local.inviot.pvcloud`).

## Differences from the original

- The built-in self-update is off; it would fetch the old incompatible APK.
- Phones set to a language other than Chinese or English use English.
- The Wi-Fi setup page waits up to three minutes (was about 25 seconds) for
  the inverter to reach the cloud server, and says what it is waiting for.
- The app asks the inverter one thing at a time; its small web server drops
  the connection when several requests pile up.
- In local mode the app stays on the inverter's Wi-Fi hotspot even though that
  hotspot has no internet.

## Log and connection test

The app keeps a log the whole time it is in use: which screens open, what is
tapped (the label only, never typed text), messages the app shows, every
request (address without the query part, never what was sent), what the
inverter answered in local mode, page errors, crashes and Wi-Fi changes. It
lives in the app's private storage and is capped at about half a megabyte;
the oldest part is dropped when it fills up.

Press and hold the app icon for two shortcuts:

- **Share log** sends the recent log.
- **Connection test** checks whether the cloud server and the inverter's
  hotspot (192.168.4.1) can be reached, and can share the result with the log.

## Build

Needs the Android SDK (build-tools 36, platform 36) and a JDK. From Git Bash:

    bash build.sh

The first build creates `signing.keystore`. Keep that file: an update only
installs over an earlier build when both are signed with the same key.

## Status

Not affiliated with the vendor. The screens and artwork in `widget/` belong to
the original authors. Login and data still go to the vendor's servers over
plain HTTP, as in the original.
