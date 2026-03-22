#!/bin/bash
set -e

if [ ! -f /app/data/users.db ] && [ -f /app/users.db ]; then
    echo 'Copying users.db to /app/data...'
    cp /app/users.db /app/data/users.db
    chmod 666 /app/data/users.db
    echo 'Database copied to /app/data'
elif [ -f /app/data/users.db ]; then
    echo 'Database already exists in /app/data'
else
    echo 'Database will be created automatically on first run'
fi

exec python run.py
