/**
 * Lightweight in-memory fakes used by tests. Expand as more Supabase-backed
 * flows are covered in later phases.
 */
export interface UploadedObject {
  bucket: string;
  path: string;
  contentType: string;
  bytes: number;
}

export class FakeStorage {
  readonly uploads: UploadedObject[] = [];
  readonly deleted: Array<{ bucket: string; path: string }> = [];
  readonly signedUrls: Array<{ bucket: string; path: string; ttl: number }> = [];
  failNextUpload = false;

  async upload(bucket: string, path: string, file: { size: number; type: string }) {
    if (this.failNextUpload) {
      this.failNextUpload = false;
      return { error: { message: 'simulated upload failure' } };
    }
    this.uploads.push({ bucket, path, contentType: file.type, bytes: file.size });
    return { error: null };
  }

  async remove(bucket: string, path: string) {
    this.deleted.push({ bucket, path });
    return { error: null };
  }

  signedUrl(bucket: string, path: string, ttl: number) {
    this.signedUrls.push({ bucket, path, ttl });
    return `https://example.supabase.co/storage/v1/object/sign/${bucket}/${path}?token=fake`;
  }
}

export class FakeClock {
  private current: Date;
  constructor(start: Date) {
    this.current = start;
  }
  now(): Date {
    return new Date(this.current.getTime());
  }
  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}
