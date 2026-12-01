
## Команды запуска

### 1) Запустить все тесты проекта

```bash
cd /home/akira/IdeaProjects/AkiraCoffee/backend
PYTHONPATH=. .venv/bin/pytest -q
```

- запускает весь backend pytest suite;
- проверяет все тестовые сценарии сразу;
- удобно для финальной проверки проекта.

### 2) Запустить только файл с тестами

```bash
cd /home/akira/IdeaProjects/AkiraCoffee/backend
PYTHONPATH=. .venv/bin/pytest tests/test_comment_service.py -q
```

- запускает только файл с unit-тестами;
- подходит для проверки именно сервиса комментариев;
- быстро и удобно при локальной отладке.

### 3) Запустить только один тест

```bash
cd /home/akira/IdeaProjects/AkiraCoffee/backend
PYTHONPATH=. .venv/bin/pytest tests/test_comment_service.py -k "validate_comment_data_accepts_valid_input" -q
```

- запускает только один конкретный сценарий;
- используется для проверки отдельной логики;
- помогает быстро находить проблему в одном тесте.

### 4) Запустить группу тестов по ключевому слову

```bash
cd /home/akira/IdeaProjects/AkiraCoffee/backend
PYTHONPATH=. .venv/bin/pytest tests/test_comment_service.py -k "moderation or validate_comment_data" -q
```

- запускает несколько тестов по совпадению имени;
- удобно для проверки логически связанных сценариев;
- помогает группировать тесты по функционалу.

### 5) Запустить с coverage

```bash
cd /home/akira/IdeaProjects/AkiraCoffee/backend
PYTHONPATH=. .venv/bin/pytest --cov=app --cov-report=term-missing tests/test_comment_service.py
```

- показывает покрытие кода тестами;
- помогает оценить, какие части сервиса покрыты проверками;
- полезно для отчета по unit testing.
