const formatFileInfo = (file) => {
  if (!file) {
    return null;
  }

  return {
    fieldName: file.fieldname,
    originalName: file.originalname,
    mimeType: file.mimetype,
    sizeInBytes: file.size,
    storedFileName: file.filename,
    destination: file.destination,
    path: file.path,
  };
};

module.exports = {
  formatFileInfo,
};
