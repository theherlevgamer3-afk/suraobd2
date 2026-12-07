/*
 * SuraObd2 native BLE bridge.
 *
 * This file is bundled into www/ble-bridge.js and loaded only inside the
 * Capacitor native app (iOS / Android). It defines window.SuraNativeBLE, which
 * the SuraObd2 web UI detects and uses instead of browser Web Bluetooth, so the
 * ELM327 adapter works on iOS too (Apple does not allow Web Bluetooth in apps).
 *
 * Uses @capacitor-community/bluetooth-le, which talks to CoreBluetooth on iOS
 * and the Android BLE stack under one JS API.
 */
import { BleClient, numberToUUID } from '@capacitor-community/bluetooth-le';

// Service UUIDs commonly advertised by ELM327 BLE adapters (Vgate, Veepeak, OBDLink, clones).
const SERVICE_HINTS = [0xfff0, 0xffe0, 0x18f0, 0xffb0, 0xfe00]
  .map(numberToUUID)
  .concat([
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    '0000fff0-0000-1000-8000-00805f9b34fb',
  ]);

const td = new TextDecoder();
const te = new TextEncoder();

const bridge = {
  deviceId: null,
  service: null,
  writeChar: null,
  notifyChar: null,
  writeNoResp: false,
  onData: () => {},
  onClose: () => {},

  async open() {
    await BleClient.initialize({ androidNeverForLocation: true });

    // Show the OS device picker. optionalServices lets us read the serial service after connecting.
    const device = await BleClient.requestDevice({ optionalServices: SERVICE_HINTS });
    this.deviceId = device.deviceId;

    await BleClient.connect(this.deviceId, () => {
      if (this.onClose) this.onClose();
    });

    // Find a characteristic we can subscribe to (notify) and one we can write to.
    const services = await BleClient.getServices(this.deviceId);
    for (const s of services) {
      let rx = null, tx = null;
      for (const c of s.characteristics) {
        const p = c.properties || {};
        if (!rx && (p.notify || p.indicate)) rx = c;
        if (!tx && (p.write || p.writeWithoutResponse)) tx = c;
      }
      if (rx && tx) {
        this.service = s.uuid;
        this.notifyChar = rx.uuid;
        this.writeChar = tx.uuid;
        this.writeNoResp = !!(tx.properties && tx.properties.writeWithoutResponse);
        break;
      }
    }
    if (!this.service) throw new Error('No serial service found on this BLE adapter.');

    await BleClient.startNotifications(
      this.deviceId, this.service, this.notifyChar,
      (value) => { this.onData(td.decode(value.buffer)); } // value is a DataView
    );

    return device.name || 'BLE adapter';
  },

  async write(s) {
    const bytes = te.encode(s);
    for (let i = 0; i < bytes.length; i += 20) {
      const slice = bytes.slice(i, i + 20);
      const dv = new DataView(slice.buffer, slice.byteOffset, slice.byteLength);
      if (this.writeNoResp) {
        await BleClient.writeWithoutResponse(this.deviceId, this.service, this.writeChar, dv);
      } else {
        await BleClient.write(this.deviceId, this.service, this.writeChar, dv);
      }
    }
  },

  async close() {
    try { if (this.deviceId) await BleClient.disconnect(this.deviceId); } catch (e) {}
    this.deviceId = null;
  },
};

window.SuraNativeBLE = bridge;
