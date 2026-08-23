# One image for both lanes, because two would drift (L26-RUN-01).
#
# The default command is the production one: gunicorn serving `config.wsgi`.
# Development does not get its own Dockerfile, it overrides `command:` in
# docker-compose.yml, which is what compose is for. An image that only ever runs
# `runserver` is not a thing anybody can deploy, and a second Dockerfile is a
# second place to forget a dependency.
#
# Nothing here names a hosting provider (owner's decision C3, 2026-08-01): no
# provider CLI, no provider base image, no build hook. It runs wherever an OCI
# image runs.
FROM python:3.13-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential ffmpeg libpq-dev netcat-traditional \
    && rm -rf /var/lib/apt/lists/*

# requirements.txt and requirements-dev.txt (QA-DEPS-004: test/lint/format
# tooling split out, since it needs no runtime-grade version ceiling) are what
# the backend directly depends on, in ranges a human picked; requirements.lock
# (QA-DEPS-003) is what actually gets installed, so the same commit always
# produces the same image. Installing from the lock file, not the ranges
# files, is the whole point: `pip install -r requirements.txt` here would let
# a transitive dependency's release today resolve differently than it did
# yesterday, on a commit that never changed. Regenerate with
# `pip install -r requirements.txt -r requirements-dev.txt` then
# `pip freeze > requirements.lock`.
COPY requirements.txt requirements-dev.txt requirements.lock .
RUN pip install --upgrade pip \
    && pip install -r requirements.lock

COPY . .

# Static files are collected once, here, rather than on every container start.
# They land in /app/staticfiles and this image does not serve them: with DEBUG
# off Django refuses to, on purpose, so /static/... answers 404 until something
# in front of it (a proxy, or the web container) serves that directory. The JSON
# API and the admin templates work without it; the admin's stylesheet does not.
# Collecting them here is what makes that possible at all, and naming the gap is
# what stops "collectstatic ran" from being read as "the admin looks right".
#
# DJANGO_DEBUG is on for this one command, and only for it. The settings module
# refuses to import in a non-DEBUG environment until a real secret key and a
# real mail backend are configured, and rightly so: those guards exist to stop a
# deployment that would silently drop password-reset messages. A build has no
# deployment configuration and must not pretend to: feeding it placeholder
# secrets to satisfy each guard would be a lie that grows by one line every time
# a new guard is added. Collecting static files reads neither the key nor the
# mail backend, and the storage backend is the plain one, so the output is
# identical either way.
RUN DJANGO_DEBUG=true python manage.py collectstatic --noinput

# Which build this is, surfaced by /healthz (L26-RUN-02). A build argument
# rather than a runtime one: the answer has to describe the image, and an image
# that can be told a different version at start is an image that can lie about
# itself. Empty by default, and the endpoint reports it as empty rather than
# inventing a value.
ARG DRIVELY_BUILD_ID=""
ENV DRIVELY_BUILD_ID=$DRIVELY_BUILD_ID

EXPOSE 8000

# Tuning stays outside the image: gunicorn reads GUNICORN_CMD_ARGS from the
# environment, so worker count, timeouts and access logging are a deployment's
# business and need no rebuild.
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--timeout", "60"]
