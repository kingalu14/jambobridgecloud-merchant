interface MediaUploadSectionProps {
  media: string[];
  isUploadingMedia: boolean;
  handleMediaUpload: (files: FileList | null) => void;
}

export function MediaUploadSection({
  media,
  isUploadingMedia,
  handleMediaUpload,
}: MediaUploadSectionProps) {
  return (
    <section className="mb-6">
      <h2 className="section-title">Product Images</h2>
      <div
        className="upload-zone flex flex-col items-center"
        aria-label="Upload product image"
      >
        {media.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {media.map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`Product preview ${idx + 1}`}
                className="w-32 h-32 object-cover rounded"
              />
            ))}
          </div>
        )}
        {isUploadingMedia && (
          <p className="text-sm text-blue-600 mb-2">Uploading...</p>
        )}
        <input
          type="file"
          accept="image/*"
          title="Upload product images"
          multiple
          disabled={isUploadingMedia}
          onChange={(e) => handleMediaUpload(e.target.files)}
        />
        <p className="text-sm text-gray-500 mt-2">
          Images will be uploaded after product creation. You can select
          multiple images.
        </p>
      </div>
    </section>
  );
}
