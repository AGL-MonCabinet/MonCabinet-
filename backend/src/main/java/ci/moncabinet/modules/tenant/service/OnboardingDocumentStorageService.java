package ci.moncabinet.modules.tenant.service;

import ci.moncabinet.core.common.BusinessException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class OnboardingDocumentStorageService {

    private static final long MAX_FILE_SIZE_BYTES = 10L * 1024L * 1024L;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "jpg", "jpeg", "png");
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "application/pdf",
            "image/jpeg",
            "image/png"
    );

    private final Path rootDir;

    public OnboardingDocumentStorageService(
            @Value("${app.upload.dir:./uploads/onboarding}") String uploadDir
    ) {
        this.rootDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public StoredDocument store(Long dossierId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("EMPTY_FILE", "Veuillez sélectionner un fichier non vide.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new BusinessException("FILE_TOO_LARGE", "Le fichier ne doit pas dépasser 10 Mo.");
        }

        String originalName = sanitizeFilename(file.getOriginalFilename());
        String ext = extractExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new BusinessException("INVALID_FILE_TYPE", "Formats acceptés : PDF, JPG ou PNG.");
        }

        String contentType = file.getContentType();
        if (contentType != null && !contentType.isBlank()
                && !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new BusinessException("INVALID_MIME_TYPE", "Type de fichier non autorisé (PDF, JPG ou PNG requis).");
        }
        String resolvedContentType = switch (ext) {
            case "pdf" -> "application/pdf";
            case "png" -> "image/png";
            default -> "image/jpeg";
        };

        Path dossierDir = rootDir.resolve(String.valueOf(dossierId)).normalize();
        if (!dossierDir.startsWith(rootDir)) {
            throw new BusinessException("INVALID_PATH", "Chemin de stockage invalide.");
        }

        String storedFilename = UUID.randomUUID() + "." + ext;
        Path target = dossierDir.resolve(storedFilename).normalize();
        if (!target.startsWith(dossierDir)) {
            throw new BusinessException("INVALID_PATH", "Chemin de fichier invalide.");
        }

        try {
            Files.createDirectories(dossierDir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new BusinessException("FILE_STORAGE_ERROR", "Impossible d'enregistrer le fichier sur le serveur.");
        }

        String relativePath = dossierId + "/" + storedFilename;
        return new StoredDocument(
                originalName,
                relativePath,
                resolvedContentType,
                file.getSize(),
                formatSizeLabel(file.getSize())
        );
    }

    public Resource loadAsResource(String relativePath) {
        if (relativePath == null || relativePath.isBlank()) {
            throw new BusinessException("FILE_NOT_FOUND", "Aucun fichier disponible pour cette pièce.");
        }
        Path resolved = rootDir.resolve(relativePath).normalize();
        if (!resolved.startsWith(rootDir) || !Files.exists(resolved)) {
            throw new BusinessException("FILE_NOT_FOUND", "Le fichier demandé est introuvable sur le serveur.");
        }
        try {
            return new UrlResource(resolved.toUri());
        } catch (MalformedURLException ex) {
            throw new BusinessException("FILE_NOT_FOUND", "Impossible de lire le fichier demandé.");
        }
    }

    private String sanitizeFilename(String raw) {
        if (raw == null || raw.isBlank()) {
            return "document.pdf";
        }
        String base = Paths.get(raw.replace('\\', '/')).getFileName().toString();
        String cleaned = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        return cleaned.length() > 180 ? cleaned.substring(cleaned.length() - 180) : cleaned;
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return "";
        }
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private String formatSizeLabel(long bytes) {
        if (bytes < 1024) {
            return bytes + " o";
        }
        if (bytes < 1024 * 1024) {
            return Math.max(1, Math.round(bytes / 1024.0)) + " Ko";
        }
        return String.format(Locale.FRANCE, "%.1f Mo", bytes / (1024.0 * 1024.0));
    }

    public record StoredDocument(
            String originalFilename,
            String storagePath,
            String contentType,
            long sizeBytes,
            String sizeLabel
    ) {}
}
