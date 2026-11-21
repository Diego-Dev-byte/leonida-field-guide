# syntax=docker/dockerfile:1
FROM maven:3.9-eclipse-temurin-21 AS backend-build
WORKDIR /build/backend
COPY backend/pom.xml ./pom.xml
RUN mvn -B dependency:copy-dependencies -DincludeScope=runtime -DoutputDirectory=target/dependency
COPY backend/src ./src
RUN mvn -B test-compile \
    && java -cp target/classes:target/test-classes br.edu.leonida.CatalogTest \
    && java -cp target/classes:target/test-classes br.edu.leonida.CommunityTest \
    && java -cp target/classes:target/test-classes br.edu.leonida.DeploymentTest \
    && mkdir -p /exports \
    && java -cp target/classes br.edu.leonida.Main --export /exports/catalog.json \
    && java -cp target/classes br.edu.leonida.Main --export-quiz /exports/quiz.json

FROM node:24-alpine AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
COPY --from=backend-build /exports/ ./public/
RUN npm test && npm run build

FROM eclipse-temurin:21-jre-jammy AS runtime
WORKDIR /app
RUN groupadd --gid 10001 leonida && useradd --uid 10001 --gid leonida --no-create-home leonida
COPY --from=backend-build /build/backend/target/classes ./classes
COPY --from=backend-build /build/backend/target/dependency ./lib
COPY --from=frontend-build /build/frontend/dist ./public
ENV APP_ENV=production BIND_ADDRESS=0.0.0.0 PORT=10000 STATIC_DIR=/app/public DATABASE_SSL_ROOT_CERT=/app/classes/certs/supabase-ca.crt
USER 10001:10001
EXPOSE 10000
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-XX:+ExitOnOutOfMemoryError", "-cp", "/app/classes:/app/lib/*", "br.edu.leonida.Main"]
