# Build this template on the operator's private E2B installation and set its
# resulting ID as E2B_TEMPLATE_ID. No credential or historical template ID is baked in.
FROM node:24-bookworm

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3-full python3-pip chromium curl wget git jq unzip \
    fonts-liberation fonts-noto \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g @anthropic-ai/claude-code@2.1.296
RUN pip3 install --break-system-packages --no-cache-dir \
    pandas numpy matplotlib seaborn requests beautifulsoup4 lxml \
    openpyxl python-docx pdfplumber tabulate jinja2

RUN useradd -m -s /bin/bash user \
    && mkdir -p /workspace /artifacts /opt/e2b-agent \
    && chown -R user:user /workspace /artifacts /home/user

# This is the research-validated Cloud.ru FM profile launcher. It reads FM_API_KEY
# only at runtime and writes a non-secret Claude Code profile in the sandbox.
COPY configure.py run-agent.py /opt/e2b-agent/
RUN chmod 755 /opt/e2b-agent/run-agent.py \
    && ln -s /opt/e2b-agent/run-agent.py /usr/local/bin/run-agent

ENV E2B_AGENT_RUNTIME=claude-code HOME=/home/user
USER user
WORKDIR /workspace
