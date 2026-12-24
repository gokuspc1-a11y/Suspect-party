FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund && mkdir /data && chown node:node /data
COPY *.js *.json *.html *.css *.wav *.woff2 *LICENSE.txt ./
ENV PORT=3210 HOST=0.0.0.0 DATA_DIR=/data
USER node
VOLUME ["/data"]
EXPOSE 3210
CMD ["node","server.js"]
