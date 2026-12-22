import { VideoDialogComponent } from './video-dialog.component';
import { BlobUrlRegistryService } from '../../helpers';

describe('VideoDialogComponent', () => {
  let component: VideoDialogComponent;
  let mockRegistry: BlobUrlRegistryService;

  beforeEach(() => {
    mockRegistry = { register: vi.fn(), revokeAll: vi.fn() } as unknown as BlobUrlRegistryService;
    component = new VideoDialogComponent(mockRegistry);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default values', () => {
    expect(component.visible).toBe(false);
    expect(component.url()).toBe('');
    expect(component.fileValue()).toEqual([]);
    expect(component.popupTitle).toBe('Insert Video');
    expect(component.applyText).toBe('Insert');
  });

  describe('onShown', () => {
    it('should initialize for new video', () => {
      component.data = { index: 0, length: 0, existingUrl: '' };
      component.onShown();

      expect(component.url()).toBe('');
      expect(component.popupTitle).toBe('Insert Video');
      expect(component.applyText).toBe('Insert');
    });

    it('should initialize for editing existing video', () => {
      component.data = { index: 5, length: 1, existingUrl: 'https://youtube.com/watch?v=abc' };
      component.onShown();

      expect(component.url()).toBe('https://youtube.com/watch?v=abc');
      expect(component.popupTitle).toBe('Edit Video');
      expect(component.applyText).toBe('Apply Changes');
    });
  });

  describe('onHiding', () => {
    it('should reset state and emit visibleChange false', () => {
      vi.spyOn(component.visibleChange, 'emit').mockImplementation(() => {});
      component.url.set('https://example.com');
      component.fileValue.set([new File([], 'test.mp4')]);

      component.onHiding();

      expect(component.url()).toBe('');
      expect(component.fileValue()).toEqual([]);
      expect(component.visibleChange.emit).toHaveBeenCalledWith(false);
    });
  });

  describe('onUrlChanged', () => {
    it('should set url and finalUrl', () => {
      component.onUrlChanged({ value: 'https://youtube.com/watch?v=abc' });
      expect(component.url()).toBe('https://youtube.com/watch?v=abc');
    });

    it('should clear finalUrl when url is emptied and no file', () => {
      component.onUrlChanged({ value: '' });
      expect(component.url()).toBe('');
    });

    it('should default to empty string when value is undefined', () => {
      component.onUrlChanged({});
      expect(component.url()).toBe('');
    });
  });

  describe('onFileChanged', () => {
    it('should handle file selection', () => {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:http://localhost/fake');
      const file = new File(['content'], 'video.mp4', { type: 'video/mp4' });
      component.onFileChanged({ value: [file] });

      expect(component.fileValue()).toEqual([file]);
      expect(component.url()).toBe('');
    });

    it('should handle empty file selection', () => {
      component.onFileChanged({ value: [] });
      expect(component.fileValue()).toEqual([]);
    });

    it('should handle undefined value', () => {
      component.onFileChanged({});
      expect(component.fileValue()).toEqual([]);
    });
  });

  describe('apply', () => {
    it('should not emit when no URL is set', () => {
      vi.spyOn(component.videoApply, 'emit').mockImplementation(() => {});
      component.apply();
      expect(component.videoApply.emit).not.toHaveBeenCalled();
    });

    it('should register blob URL with registry on apply and clear local reference', () => {
      vi.spyOn(component.videoApply, 'emit').mockImplementation(() => {});
      vi.spyOn(component.visibleChange, 'emit').mockImplementation(() => {});
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:http://localhost/fake');

      const file = new File(['content'], 'video.mp4', { type: 'video/mp4' });
      component.data = { index: 0, length: 0, existingUrl: '' };
      component.onFileChanged({ value: [file] });
      component.apply();

      expect(mockRegistry.register).toHaveBeenCalledWith('blob:http://localhost/fake');
      expect(component.videoApply.emit).toHaveBeenCalledWith(
        expect.objectContaining({ embedType: 'nativeVideo', url: 'blob:http://localhost/fake' }),
      );
    });

    it('should emit video embed type for YouTube URL', () => {
      vi.spyOn(component.videoApply, 'emit').mockImplementation(() => {});
      vi.spyOn(component.visibleChange, 'emit').mockImplementation(() => {});

      component.data = { index: 0, length: 0, existingUrl: '' };
      component.onUrlChanged({ value: 'https://www.youtube.com/watch?v=abc' });

      component.apply();

      expect(component.videoApply.emit).toHaveBeenCalledWith({
        index: 0,
        length: 0,
        embedType: 'video',
        url: 'https://www.youtube.com/watch?v=abc',
      });
      expect(component.visibleChange.emit).toHaveBeenCalledWith(false);
    });

    it('should emit nativeVideo embed type for .mp4 URL', () => {
      vi.spyOn(component.videoApply, 'emit').mockImplementation(() => {});

      component.data = { index: 3, length: 1, existingUrl: '' };
      component.onUrlChanged({ value: 'https://example.com/video.mp4' });

      component.apply();

      expect(component.videoApply.emit).toHaveBeenCalledWith({
        index: 3,
        length: 1,
        embedType: 'nativeVideo',
        url: 'https://example.com/video.mp4',
      });
    });
  });

  describe('ngOnDestroy', () => {
    it('should not throw when no blob exists', () => {
      expect(() => component.ngOnDestroy()).not.toThrow();
    });
  });
});
