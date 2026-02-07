import * as ffmpegService from '../services/ffmpeg.service';
import ffmpeg from 'fluent-ffmpeg';

jest.mock('fluent-ffmpeg');

describe('FFmpeg Service', () => {
  it('should process audio to lofi video', async () => {
    const mockFFmpeg = {
      input: jest.fn().mockReturnThis(),
      loop: jest.fn().mockReturnThis(),
      audioFilters: jest.fn().mockReturnThis(),
      videoCodec: jest.fn().mockReturnThis(),
      audioCodec: jest.fn().mockReturnThis(),
      outputOptions: jest.fn().mockReturnThis(),
      on: jest.fn().mockImplementation(function(this: any, event, cb) {
        if (event === 'end') cb();
        return this;
      }),
      save: jest.fn(),
    };

    (ffmpeg as unknown as jest.Mock).mockReturnValue(mockFFmpeg);

    await expect(ffmpegService.processLofi('input.mp3', 'image.jpg', 'output.mp4', () => {}))
      .resolves.toBeUndefined();
  });
});
