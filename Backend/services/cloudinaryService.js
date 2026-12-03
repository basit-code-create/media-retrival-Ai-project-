import { cloudinary } from "../config/cloudinary.js";

/**
 * Check whether uploaded buffer is a PDF.
 *
 * PDF files start with:
 * %PDF-
 *
 * We use this instead of changing your existing function signature.
 */
const isPdfBuffer = (fileBuffer) => {
  if (!Buffer.isBuffer(fileBuffer)) {
    return false;
  }

  return (
    fileBuffer.length >= 5 &&
    fileBuffer
      .subarray(0, 5)
      .toString("ascii") === "%PDF-"
  );
};

/**
 * Generate a proper Cloudinary PDF delivery URL.
 *
 * Cloudinary stores PDFs as image assets.
 * Adding format: "pdf" guarantees the delivery URL
 * is generated as a PDF.
 */
const getPdfDeliveryUrl = (publicId) => {
  if (!publicId) {
    throw new Error(
      "Cloudinary public ID is required for PDF delivery.",
    );
  }

  return cloudinary.url(
    publicId,
    {
      resource_type: "image",
      type: "upload",
      secure: true,
      format: "pdf",
    },
  );
};

const uploadToCloudinary = (
  fileBuffer,
  options = {},
) => {
  return new Promise(
    (resolve, reject) => {
      if (
        !fileBuffer ||
        !Buffer.isBuffer(fileBuffer)
      ) {
        return reject(
          new Error(
            "Invalid file buffer.",
          ),
        );
      }

      // ======================================================
      // DETECT PDF
      // ======================================================

      const isPdf =
        isPdfBuffer(
          fileBuffer,
        );

      // ======================================================
      // EXISTING UPLOAD OPTIONS
      // ======================================================

      const uploadOptions = {
        resource_type: "image",
        folder: "ai-media-retrieval",
        use_filename: true,
        unique_filename: true,
        overwrite: false,

        // Keep all existing custom options working.
        ...options,
      };

      // ======================================================
      // PDF-SPECIFIC UPLOAD CONFIGURATION
      // ======================================================
      //
      // We only add format=pdf when the actual uploaded
      // buffer is a PDF.
      //
      // Existing image uploads are untouched.
      // ======================================================

      if (isPdf) {
        uploadOptions.resource_type =
          "image";

        uploadOptions.format =
          "pdf";
      }

      // ======================================================
      // UPLOAD
      // ======================================================

      const uploadStream =
        cloudinary.uploader.upload_stream(
          uploadOptions,
          (
            error,
            result,
          ) => {
            if (error) {
              console.error(
                "[Cloudinary] Upload error:",
                error,
              );

              return reject(
                error,
              );
            }

            if (!result) {
              return reject(
                new Error(
                  "Cloudinary upload failed: No result returned.",
                ),
              );
            }

            // ==================================================
            // ORIGINAL CLOUDINARY URL
            // ==================================================

            let finalUrl =
              result.url;

            let finalSecureUrl =
              result.secure_url;

            // ==================================================
            // PDF DELIVERY URL
            // ==================================================
            //
            // This is the important part.
            //
            // Instead of returning a URL such as:
            //
            // .../image/upload/.../yoihxl
            //
            // we generate:
            //
            // .../image/upload/.../yoihxl.pdf
            //
            // ==================================================

            if (isPdf) {
              finalSecureUrl =
                getPdfDeliveryUrl(
                  result.public_id,
                );

              finalUrl =
                finalSecureUrl.replace(
                  "https://",
                  "http://",
                );
            }

            // ==================================================
            // RETURN
            // ==================================================
            //
            // Existing fields are preserved.
            // We only modify URL values for PDFs.
            //
            // Additional fields are included for debugging
            // and frontend document handling.
            // ==================================================

            resolve({
              publicId:
                result.public_id,

              url:
                finalUrl,

              secureUrl:
                finalSecureUrl,

              // Keep original Cloudinary URLs available.
              originalUrl:
                result.url,

              originalSecureUrl:
                result.secure_url,

              width:
                result.width,

              height:
                result.height,

              format:
                result.format,

              resourceType:
                result.resource_type,

              bytes:
                result.bytes,

              // Useful for your admission module.
              isPdf,
            });
          },
        );

      uploadStream.end(
        fileBuffer,
      );
    },
  );
};

const deleteFromCloudinary =
  async (publicId) => {
    if (!publicId) {
      throw new Error(
        "Cloudinary public ID is required.",
      );
    }

    const result =
      await cloudinary.uploader.destroy(
        publicId,
        {
          resource_type: "image",
        },
      );

    return result;
  };

export {
  uploadToCloudinary,
  deleteFromCloudinary,
};