export type UploadInput = {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  projectId: string;
};

export type StorageObject = {
  storageKey: string;
  fileUrl: string;
};

export interface StorageService {
  upload(input: UploadInput): Promise<StorageObject>;
  delete(storageKey: string): Promise<void>;
  getSignedUrl(storageKey: string): Promise<string>;
}

export class LocalStorageService implements StorageService {
  async upload(_input: UploadInput): Promise<StorageObject> {
    throw new Error('LocalStorageService upload will be implemented with AssetModule.');
  }

  async delete(_storageKey: string): Promise<void> {
    throw new Error('LocalStorageService delete will be implemented with AssetModule.');
  }

  async getSignedUrl(storageKey: string): Promise<string> {
    return storageKey;
  }
}
