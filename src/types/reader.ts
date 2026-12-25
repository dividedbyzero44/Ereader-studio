/** What runs on a Metalio E-Ink 4 Plus. It decides which book files the reader can open. */
export type MetalioFirmware = 'skelfih' | 'stock';

/** The e-reader everything is made for. One choice, shared by all tools. */
export interface ReaderChoice {
  deviceId: string;
  /** Only used for the Metalio. */
  firmware: MetalioFirmware;
  customWidth: number;
  customHeight: number;
  customPpi: number;
}
