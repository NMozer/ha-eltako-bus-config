<img src="custom_components/eltako_bus_config/brand/logo.png" alt="Bus Configurator – Series 14" height="96">

# Bus Configurator for Eltako Series 14 (Home Assistant)

[![Marketplace / HACS Custom](https://img.shields.io/badge/Marketplace%20%2F%20HACS-Custom-41BDF5.svg)](https://github.com/NMozer/ha-eltako-bus-config)

[Deutsch](README.md) · **English**

A Home Assistant integration for configuring Eltako Series 14 DIN-rail devices – an alternative to the Windows software PCT14 for its core features. You use it through its own side panel ("Eltako Bus" in the sidebar). The panel follows the Home Assistant language: German for German, English for every other language.

| Task (as in PCT14) | In the Bus Configurator |
|---|---|
| Update device list | **Scan bus** / **List only** |
| Read device memory | automatically during the scan, or **Read again** per device |
| Edit the ID table (enter push buttons/sensors) | **ID table** tab: sender ID, button, function (all PCT14 function numbers with plain-text names), channels, value |
| ID detection (listen on the bus) | **Teach-in** tab: listen through the FAM14; detected switches are kept and can be named; left/right rocker is detected |
| Assign senders to channels | **Teach-in** tab: **drag & drop** a switch chip onto a channel or choose it from the **drop-down** – a function is suggested; write all changes at once |
| Device settings | **Settings** tab (rows 0–7, known meanings annotated) and **Raw memory** |
| Identify a device | **Blink** |
| Back up / restore a project | **Backups** tab: create, download (JSON), import, compare, restore |
| Several FAM14 / projects | **Installations** tab: one installation per FAM14, import a PCT14 export, export and import a project file |
| Configure at the distribution board | **Laptop bridge**: laptop on the FAM14 via USB, open Home Assistant in the browser, connect |

Device control (lights, shutters, heating …) is still handled by a control integration, for example the [Eltako integration by grimmpp](https://github.com/grimmpp/home-assistant-eltako). The Bus Configurator only changes the configuration of the devices and complements it.

## Connection

The integration needs a serial connection to the bus. Possible options:

* **FAM14 via mini USB (recommended).** PCT14 works this way too, and eo_man also reads the device memory only this way.
* **FGW14-USB (experimental).** Eltako does not document whether the FGW14-USB in position 6 passes on memory read and write commands (ORG F0/F1/F2/F4). **Connection → Test connection** shows whether it works.
* **Direct RS485 adapter** on the bus (9600 baud).

Only one program can use an interface at a time. If your control integration already uses a gateway (e.g. FGW14-USB) or a radio stick, additionally connect the FAM14 via mini USB for the Bus Configurator:

```
HA host ──USB──► gateway of the control integration ──┐
        └─USB──► FAM14 (mini USB) ────────────────────┴── RS485 bus ── actuators
```

PCT14 and this integration must not access the FAM14 at the same time.

**Without a fixed connection:** choose "Laptop bridge only" during setup. You then configure through a laptop connected to the respective FAM14 (see below).

## Several FAM14 in the house (installations)

Each FAM14 forms an **installation**, identified by its base ID – for example one in the sub-distribution board and one in the heating distribution board. All installations live in **one** integration: sender names and the allocation of Home Assistant sender IDs apply house-wide.

* **Select an installation:** drop-down at the top of the panel. An installation that is not currently on the bus shows its stored state; changes are **queued** and written the next time it is connected.
* **Protection:** before every read and write the integration checks the base ID of the connected FAM14. If it belongs to a different installation, nothing is written.
* **New installations** are created by a bus scan, by connecting a laptop or by a PCT14 import.
* **Project file:** *Installations → Export project* saves all installations, names, senders and queued changes into one JSON file; *Import project* merges them again.

### Laptop bridge

For distribution boards without a fixed connection to the HA host:

1. Plug the laptop into the FAM14 via mini USB and open Home Assistant **via HTTPS** in the browser (Chrome, Edge, Opera or Firefox 151+).
2. *Installations → Connect laptop* and pick the FAM14's USB port.
3. The integration reads the base ID, opens the matching installation (or creates it) and works as with a permanently connected FAM14: scan, listen, assign, write.

The browser only passes the data through – backups, names and assignments go straight into Home Assistant. Web Serial is only available on HTTPS pages; `http://…:8123` is not enough.

### Importing a PCT14 export

*Installations → Import PCT14 export* creates an installation from a PCT14 XML file (or updates the one with the same base ID): devices, channel and device descriptions, sender names and the list of bus addresses whose state the FAM14 reports via radio. If the installation has already been read from the bus, the bus state stays authoritative and only names are added.

The ID table is taken over for the **FSB14, FSR14-4x and FUD14**; the mapping of PCT14 entries to memory rows has been verified on real hardware there. For other device types the entries are only displayed for now. A PCT14 export contains no settings rows (running times etc.).

### Home Assistant via radio stick

Instead of a USB gateway on every FAM14, Home Assistant can reach all installations through **one** radio stick (e.g. FAM-USB or USB300):

* *Installations → Add HA senders:* enter the base ID of the stick and choose channels. Every channel gets the next free sender ID (base ID + 1, 2, 3 …) and is entered into the ID table with the matching controller function – no teach-in with the rotary switch. The entries are queued per installation and written when it is connected.
* The **feedback IDs** of each installation (FAM14 base ID + bus address) are listed under *Installations*; the control integration needs them for the states.
* Whether the FAM14 sends feedback via radio depends on its operating mode (rotary switch, see the manual). Check range and measured values (e.g. meters) before switching over.

### Radio test

*Connection → Radio test* puts a teach-in telegram (EEP A5-38-08) or an on/off command with a freely chosen sender ID on the bus. This lets you check whether the FAM14 transmits such telegrams over the air – for example with a radio actuator in learn mode or a radio stick that is listening. The bus is not locked for this.

## Installation

**Marketplace (Home Assistant 2026.11 and later, recommended – with automatic updates):**
1. Open *Settings → Marketplace* → **Add from link**.
2. Paste `https://github.com/NMozer/ha-eltako-bus-config`, type **Integration** (if asked). The first time, Home Assistant asks for a connection to GitHub (enter the code on github.com).
3. Install "Bus-Konfigurator für Eltako Baureihe 14" and – if a repair notification asks for it – restart Home Assistant.

New versions then show up as updates.

**Older Home Assistant versions with HACS:** HACS → ⋮ → **Custom repositories** → the address above, type **Integration**.

**Manually:** copy the folder `custom_components/eltako_bus_config` to `<config>/custom_components/eltako_bus_config` and restart Home Assistant.

Then: *Settings → Devices & services → Add integration → "Bus-Konfigurator für Eltako Baureihe 14"*. Choose the interface (preferably the path below `/dev/serial/by-id/…`) and "FAM14" as gateway – or "Laptop bridge only" without a fixed connection. The panel appears in the sidebar for administrators only.

Requirement: Home Assistant 2025.1 or newer.

## Learn mode (teach-in)

1. **Teach-in → Start listening.** The bus stays unlocked – the FAM14 only passes radio telegrams on to its USB port in normal operation (nothing arrives while the bus is locked).
2. Press the switches one after another – each appears as a card on the left (highlighted), with the detected rocker. Enter names directly in the card.
3. Drag the "Left/Right rocker" chip onto a channel on the right (or choose "+ Assign sender…" in the channel). If the same switch is already entered on this device, only the channel is added – as in PCT14.
4. **Write to devices** – every device is backed up, written and verified.

Senders from the ID tables are taken over automatically, so already taught-in switches can be named too.

### DALI gateway (FDG14 / FD2G14)

In learn mode every **DALI group** (0–15) gets its own nameable tile, plus a tile **All groups (broadcast)**. Unused groups are hidden ("Show all 16 DALI groups"). Under *Devices → FDG14 → Light scenes* you can set the dim levels of the four light scenes per group (0–100 %, empty = the group stays unchanged). Memory layout according to the reference library (`eltako14bus`): group byte 0–15, 16 = broadcast; scenes in rows 2–9. **Not yet verified on real DALI hardware.**

### Sender types and single buttons

Every sender gets a type (wall switch, window handle, contact, motion detector, brightness sensor, temperature/humidity sensor, room controller, weather station, water/smoke detector, controller/Home Assistant). It is determined – in this order – by your choice › from the teach-in telegram (EEP) › from the function in device memory › from the telegram pattern. When assigning, the integration only suggests suitable functions ("All functions" stays selectable) and puts the entry in the right function group (e.g. room controller/sensor/contact on the FHK14).

**Naming channels:** in learn mode you enter the name directly in the channel tile (e.g. "Living room left"); if a named Home Assistant sender is taught in there, the tile offers to take over its name. The names also appear in the ID table and under "Taught-in".

**Quick selection:** the assign dialog offers the most important functions as buttons – on the FSB14 e.g. direction push button and central up/down for rockers, universal push button and central up, down and stop for single buttons; on switching and dimming actuators central on/off.

Wall switches can be assigned **as a rocker** (direction push button, button 5/6) or **as single buttons**. Memory values of the single buttons: 1 = top left, 2 = bottom left, 3 = top right, 4 = bottom right (1, 3 and 4 confirmed on real hardware, 2 derived).

## Typical workflow

1. **Backups → New backup.** This saves the current state of the whole bus.
2. **Devices → Scan bus.** The scan checks all 254 addresses and takes 1–3 minutes depending on the size of the bus.
3. Select a device → **ID table** → "+ Entry" or "Edit".
   * For a **Home Assistant sender** (from your control integration) you enter its sender ID. That is usually base ID + n; the panel marks such IDs. As function choose the matching "… from controller (GFVS)" function: 51 for FSR14, 31 for FSB14, 32 for FUD14, 65 for FHK14/FAE14.
   * For a **wall switch** click "Capture sender", press the switch and take over the ID – or use the **learn mode** right away.
4. At the bottom, **Write to device**. The integration
   * locks the bus,
   * reads the complete device memory and creates an **automatic backup**,
   * writes only the changed rows and reads each row back for **verification**.

## Backup format

`<config>/eltako_bus_config/backups/*.json`, for example:

```json
{
  "format": "eltako_bus_config_backup", "version": 1, "name": "Before kitchen rebuild",
  "base_id": "FF-A1-B2-80",
  "devices": [{"address": 1, "size": 4, "memory_size": 128, "model": "04013100",
               "type_key": "FSR14_4x", "memory": ["0000…", "…"]}]
}
```

When restoring, the integration checks for every device whether address, device type and memory size still match. Only rows that differ are written. A replaced device of the same type at the same address can thus be fully reprogrammed.

## Limitations (honestly)

* **Device settings** (rows 0–7 such as delays or operating modes) are manufacturer specific and not publicly documented. They are shown as hex rows; only the known fields are labelled. For changes there, a PCT14 backup as a template is the safest option.
* **Assigning bus addresses** (rotary switch pos. 10 / "assign address") is not implemented yet.
* Supported device types with ID table: FSR14-1x/2x/4x, FSR14M-2x, F4SR14-LED, FSB14, FUD14, FUD14/800W, FSG14/1-10V, FDG14, FD2G14, FAE14SSR, FHK14, F4HK14, FMZ14, FTD14. Other devices (FSU14, FMSR14, F3Z14D, FWZ14 …) are detected and shown as raw memory.
* Tested against a simulated bus, byte-exact against the reference library `eltako14bus` and on real hardware (scan, read, write with verification, listen). Still, create a backup before writing for the first time.
* **FSR14-4x with firmware 1.1** (model `04 01 11 00`) ignores bus IDs of push-button inputs such as the FTS14EM (`00-00-10-NN`) and only reacts to radio IDs. This was not seen with firmware 2.1.
* Listening only works with an unlocked bus: with the bus locked, the FAM14 does not pass radio telegrams on to the USB port.
* PCT14 import: so far ID tables are taken over for the FSB14, FSR14-4x and FUD14 (verified on hardware). For further device types, one PCT14 export plus a bus scan of the same installation are enough for the comparison.
* Whether the FAM14 transmits telegrams from Home Assistant (radio test, radio stick operation) over the air or sends feedback via radio depends on its operating mode and must be checked on your own installation before switching over.

## Development

```bash
pip install pytest-homeassistant-custom-component pyserial-asyncio-fast
pip install eltako14bus   # optional: byte comparison with the reference implementation
pytest
```

`tests/simbus.py` simulates a FAM14 and actuators (bus lock, discovery, memory read and write, radio telegrams, echo).

**Translations:** German is the source language of panel and backend. The panel wraps its texts in `t("…")`; `frontend/eltako-bus-config-i18n.js` maps each German text (and the German catalog labels and messages sent by the backend) to English. Missing entries simply show the German original. New panel texts need an entry there.

## Credits

The bus protocol and the memory layouts come from the reverse engineering in [eltako14bus](https://github.com/grimmpp/eltako14bus) (Christian Amsüss, Energy Harvesting Solutions, Philipp Grimm), complemented by [eo_man](https://github.com/grimmpp/enocean-device-manager). This integration contains no code from these projects but its own asynchronous implementation. "Eltako" and "PCT14" are trademarks of Eltako GmbH and are only used here to state which devices this software works with. This project is not a product of Eltako and is not affiliated with Eltako GmbH.

## Logo

Own design (DIN-rail devices with rotary switch, radio and bus line); it uses no trademarks, logos or colours of Eltako. Source files in `docs/brand-src/`. Home Assistant shows it automatically from version 2026.3 (`custom_components/eltako_bus_config/brand/`).

## License

MIT – see [LICENSE](LICENSE).
