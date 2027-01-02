package ci.moncabinet.core.storage;

public interface DocumentStorage {

    StoredDocument store(String folder, byte[] content, String extension);

    byte[] load(String storageKey);

    void delete(String storageKey);

    record StoredDocument(String storageKey, String contentType, long sizeBytes) {}
}
