.PHONY: backend frontend install migrate makemigrations

DATABASE_URL=postgres://secrets_user:secrets_password@localhost:5432/secrets_db

# Lancer le backend Django
backend:
	cd backend && set DATABASE_URL=$(DATABASE_URL) && venv\Scripts\python.exe manage.py runserver 8000

# Lancer le frontend Next.js
frontend:
	cd frontend && npm run dev

# Installer les dépendances
install:
	cd backend && venv\Scripts\pip.exe install -r requirements.txt
	cd frontend && npm install

# Appliquer les migrations
migrate:
	cd backend && set DATABASE_URL=$(DATABASE_URL) && venv\Scripts\python.exe manage.py migrate

# Créer les migrations
makemigrations:
	cd backend && set DATABASE_URL=$(DATABASE_URL) && venv\Scripts\python.exe manage.py makemigrations
