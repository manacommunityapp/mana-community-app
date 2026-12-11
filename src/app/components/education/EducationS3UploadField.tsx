import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { mediaService } from '../../../services/files/mediaService';

interface Props {
  communityId: number;
  moduleId: string;
  label?: string;
  accept?: string;
  multiple?: boolean;
  onUploaded: (mediaId: string, fileName: string) => void;
}

/**
 * Reusable S3 Media Upload Picker for Mana Education forms.
 * Uploads directly via /api/media/upload (module = 'EDUCATION') and returns the S3-backed media UUID.
 */
export function EducationS3UploadField({
  communityId,
  moduleId,
  label = 'Upload to S3',
  accept = '.pdf,.png,.jpg,.jpeg,.doc,.docx,.ppt,.pptx',
  multiple = false,
  onUploaded,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!communityId) {
      setStatus('Community context missing');
      return;
    }
    setUploading(true);
    setStatus('');
    try {
      for (const file of Array.from(files)) {
        const res = await mediaService.upload(file, {
          module: 'EDUCATION',
          moduleId,
          communityId,
          caption: file.name,
        });
        onUploaded(res.id, file.name);
        setStatus(`Uploaded ${file.name}`);
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'S3 upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <button
        type="button"
        disabled={uploading || !communityId}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50"
      >
        <Upload size={14} />
        {uploading ? 'Uploading…' : label}
      </button>
      {status && <span className="text-xs text-slate-600">{status}</span>}
    </div>
  );
}
