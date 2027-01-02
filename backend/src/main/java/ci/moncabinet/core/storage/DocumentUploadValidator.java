package ci.moncabinet.core.storage;

import ci.moncabinet.core.common.BusinessException;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;

@Component
public class DocumentUploadValidator {

    private static final Map<String, String> EXTENSIONS = Map.of(
            "application/pdf", ".pdf",
            "image/png", ".png",
            "image/jpeg", ".jpg",
            "image/webp", ".webp"
    );

    public ValidatedUpload validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("EMPTY_FILE", "Veuillez sélectionner un fichier à transmettre.");
        }
        String contentType = file.getContentType() == null
                ? "" : file.getContentType().split(";")[0].trim().toLowerCase(Locale.ROOT);
        String extension = EXTENSIONS.get(contentType);
        if (extension == null) {
            throw new BusinessException(
                    "UNSUPPORTED_FILE_TYPE",
                    "Format non accepté. Utilisez un fichier PDF, PNG, JPEG ou WEBP."
            );
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BusinessException("FILE_READ_ERROR", "Impossible de lire le fichier transmis.");
        }
        if (!matchesSignature(contentType, bytes)) {
            throw new BusinessException(
                    "FILE_SIGNATURE_INVALID",
                    "Le contenu du fichier ne correspond pas à son format déclaré."
            );
        }
        return new ValidatedUpload(
                bytes,
                contentType,
                extension,
                sanitizeFilename(file.getOriginalFilename()),
                formatSize(bytes.length)
        );
    }

    private boolean matchesSignature(String contentType, byte[] b) {
        return switch (contentType) {
            case "application/pdf" -> startsWith(b, "%PDF-".getBytes());
            case "image/png" -> b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 0x50
                    && b[2] == 0x4E && b[3] == 0x47 && b[4] == 0x0D && b[5] == 0x0A
                    && b[6] == 0x1A && b[7] == 0x0A;
            case "image/jpeg" -> b.length >= 3 && (b[0] & 0xFF) == 0xFF
                    && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
            case "image/webp" -> b.length >= 12 && startsWith(b, "RIFF".getBytes())
                    && startsWithRange(b, 8, "WEBP".getBytes());
            default -> false;
        };
    }

    private boolean startsWith(byte[] data, byte[] prefix) {
        return startsWithRange(data, 0, prefix);
    }

    private boolean startsWithRange(byte[] data, int offset, byte[] prefix) {
        if (data.length < offset + prefix.length) return false;
        for (int i = 0; i < prefix.length; i++) {
            if (data[offset + i] != prefix[i]) return false;
        }
        return true;
    }

    private String sanitizeFilename(String original) {
        if (original == null || original.isBlank()) return "document" + ".pdf";
        String name = original.replace('\\', '/');
        int slash = name.lastIndexOf('/');
        if (slash >= 0) name = name.substring(slash + 1);
        name = name.replaceAll("[^\\p{L}\\p{N}._ -]", "").trim();
        if (name.isBlank()) name = "document";
        return name.length() > 180 ? name.substring(name.length() - 180) : name;
    }

    private String formatSize(long bytes) {
        if (bytes < 1024) return bytes + " o";
        if (bytes < 1024 * 1024) return String.format(Locale.FRANCE, "%.0f Ko", bytes / 1024.0);
        return String.format(Locale.FRANCE, "%.1f Mo", bytes / (1024.0 * 1024.0));
    }

    public record ValidatedUpload(
            byte[] bytes,
            String contentType,
            String extension,
            String filename,
            String sizeLabel
    ) {}
}
