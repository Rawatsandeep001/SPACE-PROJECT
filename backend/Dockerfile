FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

RUN groupadd --system spring && \
    useradd --system --gid spring spring

COPY --chown=spring:spring target/space-science-backend-1.0.0.jar app.jar

USER spring

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
