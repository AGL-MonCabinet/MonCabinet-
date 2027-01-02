package ci.moncabinet.core.storage;

import ci.moncabinet.core.common.BusinessException;
import ci.moncabinet.core.common.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.UUID;

@Component
public class LocalDocumentStorage implements DocumentStorage {

    private final Path root;
    private final long maxBytes;

    public LocalDocumentStorage(
            @Value("${app.storage.root:./data/documents}") String rootPath,
            @Value("${app.storage.max-bytes:10485760}") long maxBytes
    ) {
        this.root = Path.of(rootPath).toAbsolutePath().normalize();
        this.maxBytes = maxBytes;
    }

    @Override
    public StoredDocument store(String folder, byte[] content, String extension) {
        if (content == null || content.length == 0) {
            throw new BusinessException("EMPTY_FILE", "Le fichier transmis est vide.");
        }
        if (content.length > maxBytes) {
            throw new BusinessException("FILE_TOO_LARGE", "Le fichier dépasse la taille maximale autorisée (10 Mo).");
        }
        String safeFolder = sanitizeSegment(folder);
        String safeExtension = extension.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9.]", "");
        String key = safeFolder + "/" + UUID.randomUUID() + safeExtension;
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible d'enregistrer le fichier sur le disque.", e);
        }
        return new StoredDocument(key, contentTypeFor(extension), content.length);
    }

    @Override
    public byte[] load(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) {
            throw new ResourceNotFoundException("Aucun fichier associé à ce document.");
        }
        Path file = resolve(storageKey);
        if (!Files.isRegularFile(file)) {
            throw new ResourceNotFoundException("Le fichier associé à ce document est introuvable.");
        }
        try {
            return Files.readAllBytes(file);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de lire le fichier demandé.", e);
        }
    }

    @Override
    public void delete(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) return;
        try {
            Files.deleteIfExists(resolve(storageKey));
        } catch (IOException ignored) {
            // Best effort cleanup, metadata is already updated.
        }
    }

    private Path resolve(String key) {
        Path candidate = root.resolve(key).normalize();
        if (!candidate.startsWith(root) || candidate.equals(root)) {
            throw new BusinessException("INVALID_STORAGE_KEY", "Chemin de fichier invalide.");
        }
        return candidate;
    }

    private String sanitizeSegment(String value) {
        String clean = value == null ? "" : value.replace('\\', '/')
                .replaceAll("[^A-Za-z0-9_/-]", "")
                .replaceAll("/+", "/")
                .replaceAll("^/+|/+$", "");
        if (clean.isBlank() || clean.contains("..")) {
            throw new BusinessException("INVALID_STORAGE_KEY", "Dossier de stockage invalide.");
        }
        return clean;
    }

    private String contentTypeFor(String extension) {
        return switch (extension.toLowerCase(Locale.ROOT)) {
            case ".pdf" -> "application/pdf";
            case ".png" -> "image/png";
            case ".jpg", ".jpeg" -> "image/jpeg";
            case ".webp" -> "image/webp";
            default -> "application/octet-stream";
        };
    }
}
