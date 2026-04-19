const { formatFileInfo } = require("../services/uploadService");

const uploadFile = (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "No file uploaded. Please use the field name 'file'.",
    });
  }

  const fileInfo = formatFileInfo(req.file);

  return res.status(200).json({
    message: "File uploaded successfully",
    file: fileInfo,
  });
};

module.exports = {
  uploadFile,
};
