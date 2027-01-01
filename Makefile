.PHONY: setup setup-env install build test dev vercel-install vercel-login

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
	}' app/.env.development.local.example > app/.env.development.local

install:
	cd app && npm install

build:
	cd app && npm run build

test:
	cd app && npm test

dev:
	cd app && npm run dev

vercel-install:
	npm install --global vercel

vercel-login: vercel-install
	vercel login
