import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { KeyBundle } from './key-bundle.schema.js';

export interface UploadBundle {
  registrationId: number;
  identityKey: string;
  signedPreKey: { id: number; publicKey: string; signature: string };
  kyberLastResort: { id: number; publicKey: string; signature: string };
  preKeys: { id: number; publicKey: string }[];
  kyberPreKeys: { id: number; publicKey: string; signature: string }[];
}

interface OneTimeKey { id: number; publicKey: string; signature?: string }

function validKeys(list: unknown, needSignature: boolean): list is OneTimeKey[] {
  return (
    Array.isArray(list) &&
    list.length <= 200 &&
    list.every(
      (k: any) =>
        Number.isInteger(k?.id) && k.id > 0 && k.id <= 0xffffff &&
        typeof k.publicKey === 'string' && k.publicKey.length < 4000 &&
        (!needSignature || (typeof k.signature === 'string' && k.signature.length < 400)),
    )
  );
}

@Injectable()
export class KeysService {
  constructor(@InjectModel(KeyBundle.name) private bundles: Model<KeyBundle>) {}

  async upload(username: string, b: UploadBundle) {
    const ok =
      b &&
      Number.isInteger(b.registrationId) &&
      typeof b.identityKey === 'string' &&
      b.signedPreKey &&
      b.kyberLastResort &&
      Array.isArray(b.preKeys) &&
      Array.isArray(b.kyberPreKeys) &&
      b.preKeys.length <= 200 &&
      b.kyberPreKeys.length <= 200;
    if (!ok) throw new BadRequestException('Invalid key bundle');

    await this.bundles.findOneAndUpdate(
      { username },
      {
        username,
        registrationId: b.registrationId,
        identityKey: b.identityKey,
        signedPreKey: b.signedPreKey,
        kyberLastResort: b.kyberLastResort,
        preKeys: b.preKeys,
        kyberPreKeys: b.kyberPreKeys,
      },
      { upsert: true },
    );
    return { ok: true };
  }

  async fetch(username: string) {
    // Each call atomically removes ONE one-time key of each kind,
    // so the same one-time key is never handed out twice.
    const ec: any = await this.bundles
      .findOneAndUpdate({ username, 'preKeys.0': { $exists: true } }, { $pop: { preKeys: -1 } })
      .lean();
    const ky: any = await this.bundles
      .findOneAndUpdate({ username, 'kyberPreKeys.0': { $exists: true } }, { $pop: { kyberPreKeys: -1 } })
      .lean();

    const base: any = ec ?? ky ?? (await this.bundles.findOne({ username }).lean());
    if (!base) throw new NotFoundException('No keys for this user');

    return {
      registrationId: base.registrationId,
      identityKey: base.identityKey,
      signedPreKey: base.signedPreKey,
      preKey: ec?.preKeys?.[0] ?? null,
      kyberPreKey: ky?.kyberPreKeys?.[0] ?? base.kyberLastResort,
    };
  }

  // How many one-time keys are left for this user
  async counts(username: string) {
    const b: any = await this.bundles.findOne({ username }).select('preKeys kyberPreKeys').lean();
    return { preKeys: b?.preKeys?.length ?? 0, kyberPreKeys: b?.kyberPreKeys?.length ?? 0 };
  }

  // Add fresh one-time keys (keeps the newest 300 of each kind)
  async replenish(username: string, b: { preKeys: OneTimeKey[]; kyberPreKeys: OneTimeKey[] }) {
    if (!validKeys(b?.preKeys, false) || !validKeys(b?.kyberPreKeys, true)) {
      throw new BadRequestException('Invalid keys');
    }
    const res = await this.bundles.updateOne({ username }, {
      $push: {
        preKeys: { $each: b.preKeys, $slice: -300 },
        kyberPreKeys: { $each: b.kyberPreKeys, $slice: -300 },
      },
    } as any);
    if (res.matchedCount === 0) throw new NotFoundException('No keys for this user');
    return { ok: true };
  }
}