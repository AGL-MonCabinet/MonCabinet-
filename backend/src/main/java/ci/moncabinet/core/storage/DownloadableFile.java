package ci.moncabinet.core.storage;

public record DownloadableFile(byte[] content, String filename, String contentType) {}
