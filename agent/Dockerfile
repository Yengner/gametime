FROM golang:1 AS go

FROM node:24-slim
RUN apt-get update && apt-get install -y git ripgrep curl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=go /usr/local/go /usr/local/go
ENV PATH="/usr/local/go/bin:${PATH}"
RUN npm install -g @anthropic-ai/claude-code
RUN git config --system --add safe.directory /workspace
RUN mkdir -p /workspace/node_modules /home/node/.claude && chown -R node:node /workspace /home/node
USER node
WORKDIR /workspace