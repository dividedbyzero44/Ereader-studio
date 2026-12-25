import { DEVICE_PRESETS } from '../constants/devices';
import { METALIO_ID } from '../lib/readerRules';
import type { MetalioFirmware, ReaderChoice } from '../types/reader';
import { NumberField } from './ui/controls';

interface ReaderPickerProps {
  reader: ReaderChoice;
  onChange: (reader: ReaderChoice) => void;
  /** The firmware decides the book format; for a picture it does not matter. */
  withFirmware: boolean;
}

/** The e-reader everything is made for. The Metalio is listed once per firmware. */
export function ReaderPicker({ reader, onChange, withFirmware }: ReaderPickerProps) {
  const options = DEVICE_PRESETS.flatMap((d) => {
    if (d.isCustom) return [{ value: d.id, label: 'Other screen' }];
    const size = `${d.portraitWidth}×${d.portraitHeight}`;
    if (d.id !== METALIO_ID || !withFirmware) return [{ value: d.id, label: `${d.name}, ${size}` }];
    return [
      { value: `${d.id}/skelfih`, label: `${d.name}, Skelfih Reader` },
      { value: `${d.id}/stock`, label: `${d.name}, stock firmware` },
    ];
  });
  const value =
    reader.deviceId === METALIO_ID && withFirmware ? `${METALIO_ID}/${reader.firmware}` : reader.deviceId;

  return (
    <label className="flex min-w-0 flex-1 items-center gap-2 text-sm lg:flex-none">
      <span className="text-mute">Reader</span>
      <select
        value={value}
        onChange={(e) => {
          const [deviceId, firmware] = e.target.value.split('/');
          onChange({ ...reader, deviceId, firmware: (firmware as MetalioFirmware | undefined) ?? reader.firmware });
        }}
        className="h-10 min-w-0 flex-1 rounded-md border border-line bg-field px-2.5 font-semibold text-ellipsis lg:w-[310px]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Size of a screen that is not on the list. */
export function CustomScreen({
  reader,
  onChange,
  wide,
}: Omit<ReaderPickerProps, 'withFirmware'> & { wide?: boolean }) {
  if (reader.deviceId !== 'custom') return null;
  return (
    <section aria-label="Size of your screen" className={`grid grid-cols-3 gap-2 ${wide ? '' : 'mb-4 lg:grid-cols-2'}`}>
      <NumberField
        label="Width, pixels"
        min={120}
        max={4096}
        value={reader.customWidth}
        onChange={(customWidth) => onChange({ ...reader, customWidth })}
      />
      <NumberField
        label="Height, pixels"
        min={120}
        max={4096}
        value={reader.customHeight}
        onChange={(customHeight) => onChange({ ...reader, customHeight })}
      />
      <NumberField
        label="Pixels per inch"
        min={72}
        max={600}
        value={reader.customPpi}
        onChange={(customPpi) => onChange({ ...reader, customPpi })}
      />
    </section>
  );
}
