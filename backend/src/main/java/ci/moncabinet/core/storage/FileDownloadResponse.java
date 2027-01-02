package ci.moncabinet.core.storage;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

public final class FileDownloadResponse {
    private FileDownloadResponse() {}

    public static ResponseEntity<byte[]> of(DownloadableFile file, String fallbackName) {
        String filename = file.filename() != null && !file.filename().isBlank() ? file.filename() : fallbackName;
        MediaType contentType;
        try {
            contentType = MediaType.parseMediaType(file.contentType());
        } catch (Exception ignored) {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename, java.nio.charset.StandardCharsets.UTF_8).build().toString())
                .contentType(contentType)
                .contentLength(file.content().length)
                .body(file.content());
    }
}
