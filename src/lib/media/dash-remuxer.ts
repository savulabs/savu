import { tr } from '../i18n';
import {
  BufferSource,
  BufferTarget,
  EncodedAudioPacketSource,
  EncodedPacketSink,
  EncodedVideoPacketSource,
  Input,
  MP4,
  Mp4OutputFormat,
  Output,
} from 'mediabunny';

/**
 * Losslessly remuxes separate DASH fMP4 (.m4s) video + audio buffers into a single
 * standard playable MP4 file (stream copy, zero re-encoding).
 */
export async function remuxDashToMp4(
  videoBuffer: ArrayBuffer,
  audioBuffer?: ArrayBuffer,
): Promise<ArrayBuffer> {
  const videoInput = new Input({
    formats: [MP4],
    source: new BufferSource(videoBuffer),
  });

  const audioInput = audioBuffer
    ? new Input({
        formats: [MP4],
        source: new BufferSource(audioBuffer),
      })
    : null;

  try {
    const videoTrack = await videoInput.getPrimaryVideoTrack();
    const videoCodec = videoTrack ? await videoTrack.getCodec() : null;
    if (!videoTrack || !videoCodec) {
      throw new Error(tr('rt.dashNoTrack'));
    }

    // Safety guard: if the video container already carries its own embedded audio track
    // (e.g. an already-muxed progressive MP4), always preserve its own audio rather than
    // overwriting it with an external audio buffer.
    const embeddedAudioTrack = await videoInput.getPrimaryAudioTrack();
    const embeddedAudioCodec = embeddedAudioTrack ? await embeddedAudioTrack.getCodec() : null;
    const externalAudioTrack =
      !(embeddedAudioTrack && embeddedAudioCodec) && audioInput
        ? await audioInput.getPrimaryAudioTrack()
        : null;
    const externalAudioCodec = externalAudioTrack ? await externalAudioTrack.getCodec() : null;

    const audioTrack =
      embeddedAudioTrack && embeddedAudioCodec ? embeddedAudioTrack : externalAudioTrack;
    const audioCodec =
      embeddedAudioTrack && embeddedAudioCodec ? embeddedAudioCodec : externalAudioCodec;

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });

    const [videoDecoderConfig, videoRotation] = await Promise.all([
      videoTrack.getDecoderConfig(),
      videoTrack.getRotation(),
    ]);
    const videoSource = new EncodedVideoPacketSource(videoCodec);
    output.addVideoTrack(videoSource, {
      rotation: videoRotation,
    });

    let audioSource: EncodedAudioPacketSource | null = null;
    let audioDecoderConfig: AudioDecoderConfig | null = null;
    if (audioTrack && audioCodec) {
      audioDecoderConfig = await audioTrack.getDecoderConfig();
      audioSource = new EncodedAudioPacketSource(audioCodec);
      output.addAudioTrack(audioSource);
    }

    await output.start();

    const tasks: Promise<void>[] = [];

    tasks.push(
      (async () => {
        const sink = new EncodedPacketSink(videoTrack);
        let first = true;
        for await (const packet of sink.packets()) {
          if (first) {
            await videoSource.add(
              packet,
              videoDecoderConfig ? { decoderConfig: videoDecoderConfig } : undefined,
            );
            first = false;
          } else {
            await videoSource.add(packet);
          }
        }
        videoSource.close();
      })(),
    );

    if (audioTrack && audioSource) {
      const aSource = audioSource;
      tasks.push(
        (async () => {
          const sink = new EncodedPacketSink(audioTrack);
          let first = true;
          for await (const packet of sink.packets()) {
            if (first) {
              await aSource.add(
                packet,
                audioDecoderConfig ? { decoderConfig: audioDecoderConfig } : undefined,
              );
              first = false;
            } else {
              await aSource.add(packet);
            }
          }
          aSource.close();
        })(),
      );
    }

    await Promise.all(tasks);
    await output.finalize();

    if (!target.buffer) {
      throw new Error(tr('rt.hlsEmptyOutput'));
    }
    return target.buffer;
  } finally {
    videoInput.dispose();
    audioInput?.dispose();
  }
}
