#!/usr/bin/env bash

missing=0

if [[ -z "${VERCEL_TOKEN:-}" ]]; then
  echo "::error::GitHub Actions secret VERCEL_TOKEN is missing or unavailable to this workflow."
  missing=1
fi

if [[ -z "${VERCEL_ORG_ID:-}" ]]; then
  echo "::error::GitHub Actions secret VERCEL_ORG_ID is missing or unavailable to this workflow."
  missing=1
fi

if [[ -z "${VERCEL_PROJECT_ID:-}" ]]; then
  echo "::error::GitHub Actions secret VERCEL_PROJECT_ID is missing or unavailable to this workflow."
  missing=1
fi

if [[ "$missing" -ne 0 ]]; then
  exit 1
fi
