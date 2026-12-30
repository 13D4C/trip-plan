FROM rust:bookworm AS build
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src src
RUN cargo build --locked --release

FROM debian:bookworm-slim
COPY --from=build /app/target/release/tripplan-api /usr/local/bin/tripplan-api
USER 65534:65534
EXPOSE 8000
CMD ["tripplan-api"]
