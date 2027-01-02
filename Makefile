.PHONY: setup setup-env install build test lint check dev vercel-install vercel-login

APP_DIR ?= frontend

setup: setup-env install vercel-login

setup-env:
	@if [ -z "$$STADIA_API_KEY" ]; then \
		echo "Set STADIA_API_KEY before running make setup-env." >&2; \
		exit 1; \
	fi
	@awk '{ \
		if ($$0 ~ /^VITE_STADIA_API_KEY=/) \
			print "VITE_STADIA_API_KEY=" ENVIRON["STADIA_API_KEY"]; \
		else \
			print; \
	}' $(APP_DIR)/.env.development.local.example > $(APP_DIR)/.env.development.local

install:
	cd $(APP_DIR) && npm install

build:
	cd $(APP_DIR) && npm run build

test:
	cd $(APP_DIR) && npm test

lint:
	cd $(APP_DIR) && npm run lint

check: test lint build

dev:
	cd $(APP_DIR) && npm run dev

vercel-install:
	npm install --global vercel

vercel-login: vercel-install
	vercel login
