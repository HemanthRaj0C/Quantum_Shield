# QuantumShield PQC Reverse Proxy Container
# NIST FIPS 203 (ML-KEM-768 / CRYSTALS-Kyber)
FROM python:3.11-slim

WORKDIR /app

# Install build dependencies & liboqs requirement
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    g++ \
    cmake \
    ninja-build \
    git \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy package sources
COPY pyproject.toml .
COPY quantumshield_proxy/ quantumshield_proxy/
COPY README.md .

# Install dependencies and package
RUN pip install --no-cache-dir .

EXPOSE 8443

ENTRYPOINT ["quantumshield-proxy"]
CMD ["--port", "8443", "--upstream", "http://localhost:3001", "--mode", "KYBER_PQC"]
