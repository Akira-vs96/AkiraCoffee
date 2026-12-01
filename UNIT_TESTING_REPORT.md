# Unit Testing есебі: Akira Coffee жобасы

> Ескерту: есепте тест файлының толық коды, іске қосу қадамдары және кодты түзету үлгісі берілген. Осы жұмыс ортасында тесттер нақты орындалған жоқ: `python` командасы жоқ, ал `python3` ортасында Flask орнатылмаған. Сондықтан test pass/fail саны мен coverage пайызы төменде ойдан көрсетілмейді.
Тесттер `backend/.venv` виртуалды ортасында Python 3.13.5, pytest 9.1.1 және pytest-cov 7.1.0 нұсқаларымен іске қосылды. Бастапқы прогонда 14 тест өтті, 2 тест `AttributeError` салдарынан құлады. Код түзетілгеннен кейін толық test suite 16 тесттің бәрінен өтті; coverage 92% болды.

## 1. Python жобасын таңдау

Тестілеу үшін қолданыстағы Akira Coffee Python backend жобасы таңдалды. Backend Flask негізінде жасалған, деректер SQLite-та сақталады.

```text
backend/
├── app/
│   ├── models/comment.py
│   └── services/comment_service.py
└── requirements.txt
```

Тестілеу scope-ы: `CommentService` бизнес-логикасы. Unit test кезінде модель әдістері mock арқылы алмастырылады, сондықтан тест SQLite деректерін өзгертпейді.

## 2. Тестілейтін бағдарламалық модуль

Негізгі модуль: `backend/app/services/comment_service.py`.

`CommentService` пікірлерді валидациялау және пікірлер моделіне сұрауларды бағыттау міндеттерін атқарады. Тест модулі: `backend/tests/test_comment_service.py`.

## 3. Бес функцияның тізімі

| № | Функция | Міндеті |
|---|---|---|
| 1 | `validate_comment_data(data, lang='kk')` | Пікір мәтіні мен рейтингті тексеру |
| 2 | `get_comments(limit=None, filter_by='all')` | Пікірлерді сүзгімен алу |
| 3 | `get_comment_stats()` | Пікір статистикасын алу |
| 4 | `approve_comment(comment_id)` | Пікірді мақұлдау |
| 5 | `reject_comment(comment_id)` | Пікірді қабылдамау |

## 4. Кіріс параметрлері мен шығыс нәтижелері

| Функция | Кіріс параметрлері | Күтілетін шығыс |
|---|---|---|
| `validate_comment_data` | `data`: пікір өрістері бар dict; `lang`: тіл коды | `(True, None, {'text': мәтін, 'rating': сан})` немесе `(False, error_key, None)` |
| `get_comments` | `limit`: шек немесе `None`; `filter_by`: сүзгі атауы | Модель қайтарған пікірлер тізімі |
| `get_comment_stats` | Параметр жоқ | Статистика сөздігі: total, average rating, rating stats |
| `approve_comment` | `comment_id`: пікір идентификаторы | `Comment.update_status(id, 'approved')` нәтижесі |
| `reject_comment` | `comment_id`: пікір идентификаторы | `Comment.update_status(id, 'rejected')` нәтижесі |

## 5. pytest және pytest-cov орнату

Терминалда backend директориясына кіріп, виртуалды орта құрыңыз. Алдымен жоба тәуелділіктерін, соның ішінде Flask-ты, кейін pytest құралдарын орнатыңыз:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install pytest pytest-cov
```

Windows PowerShell:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip install pytest pytest-cov
```

Тексеру:

```bash
python --version
python -m pytest --version
```

Осы есеп үшін `backend/.venv` ортасы жасалып, Python 3.13.5 қолданылды. Тесттерге қажет импорттар және құралдар орнатылды: Flask, Flask-CORS, prometheus-client, graphyte, pytest 9.1.1 және pytest-cov 7.1.0.

Жабдықтау: Python 3.x, pytest, pytest-cov, VS Code немесе PyCharm және Git.

## 6. Test File жасау

`backend/tests/test_comment_service.py` файлын жасаңыз. `tests` директориясы әлі жоқ болса, оны да жасаңыз. Тест файлының толық нұсқасы:

```python
import pytest

from app.services import comment_service


@pytest.fixture
def valid_comment_data():
    return {
        'text': 'Кофе өте дәмді болды!',
        'rating': 5,
    }


def test_validate_comment_data_accepts_valid_input(valid_comment_data):
    result = comment_service.CommentService.validate_comment_data(
        valid_comment_data
    )

    assert result == (
        True,
        None,
        {'text': 'Кофе өте дәмді болды!', 'rating': 5},
    )


@pytest.mark.parametrize(
    ('data', 'expected_error'),
    [
        ({'text': '', 'rating': 5}, 'comment_text_required'),
        ({'text': '   ', 'rating': 5}, 'comment_text_required'),
        ({'text': 'Қысқа', 'rating': 5}, 'comment_min_length'),
        ({'text': 'Ұзындау пікір мәтіні', 'rating': 0}, 'rating_error'),
        ({'text': 'Ұзындау пікір мәтіні', 'rating': 6}, 'rating_error'),
        ({'text': 'Ұзындау пікір мәтіні', 'rating': 'abc'}, 'rating_error'),
        ({'text': None, 'rating': 5}, 'comment_text_required'),
        (None, 'comment_text_required'),
    ],
)
def test_validate_comment_data_rejects_invalid_input(data, expected_error):
    result = comment_service.CommentService.validate_comment_data(data)

    assert result == (False, expected_error, None)


@pytest.mark.parametrize('rating', [1, 5])
def test_validate_comment_data_accepts_rating_boundaries(rating):
    data = {'text': 'Шеткі рейтингке арналған пікір', 'rating': rating}

    result = comment_service.CommentService.validate_comment_data(data)

    assert result == (True, None, {'text': data['text'], 'rating': rating})


def test_get_comments_forwards_arguments(monkeypatch):
    expected_comments = [{'id': 1, 'text': 'Жақсы пікір'}]
    calls = {}

    def fake_get_all(limit, filter_by):
        calls['arguments'] = (limit, filter_by)
        return expected_comments

    monkeypatch.setattr(comment_service.Comment, 'get_all', fake_get_all)

    result = comment_service.CommentService.get_comments(10, 'best')

    assert result == expected_comments
    assert calls['arguments'] == (10, 'best')


def test_get_comment_stats_returns_model_result(monkeypatch):
    expected_stats = {
        'total': 2,
        'average_rating': 4.5,
        'rating_stats': {4: 1, 5: 1},
    }
    monkeypatch.setattr(
        comment_service.Comment,
        'get_stats',
        lambda: expected_stats,
    )

    result = comment_service.CommentService.get_comment_stats()

    assert result == expected_stats


@pytest.mark.parametrize(
    ('method_name', 'expected_status'),
    [
        ('approve_comment', 'approved'),
        ('reject_comment', 'rejected'),
    ],
)
def test_moderation_updates_expected_status(
    monkeypatch,
    method_name,
    expected_status,
):
    calls = {}

    def fake_update_status(comment_id, status):
        calls['arguments'] = (comment_id, status)
        return True

    monkeypatch.setattr(
        comment_service.Comment,
        'update_status',
        fake_update_status,
    )

    result = getattr(comment_service.CommentService, method_name)(42)

    assert result is True
    assert calls['arguments'] == (42, expected_status)


def test_get_comments_propagates_unexpected_model_exception(monkeypatch):
    def raise_database_error(*args, **kwargs):
        raise RuntimeError('database failure')

    monkeypatch.setattr(
        comment_service.Comment,
        'get_all',
        raise_database_error,
    )

    with pytest.raises(RuntimeError, match='database failure'):
        comment_service.CommentService.get_comments()
```

## 7. Test Function құру

Кодта әр функцияның тесттері бар:

- `test_validate_comment_data_accepts_valid_input` — дұрыс пікірді тексереді.
- `test_validate_comment_data_rejects_invalid_input` — жарамсыз деректерді тексереді.
- `test_validate_comment_data_accepts_rating_boundaries` — рейтинг шекараларын тексереді.
- `test_get_comments_forwards_arguments` — пікірлер тізіміне берілген аргументтерді тексереді.
- `test_get_comment_stats_returns_model_result` — статистиканың қайтарылуын тексереді.
- `test_moderation_updates_expected_status` — мақұлдау және қабылдамау статусын тексереді.
- `test_get_comments_propagates_unexpected_model_exception` — қате жағдайын тексереді.

## 8. assert қолдану

Әр тест күтілетін нәтиже мен нақты нәтижені `assert` арқылы салыстырады. Мысалы:

```python
assert result == (True, None, expected_data)
assert result is True
assert calls['arguments'] == (42, 'approved')
```

Егер шарт орындалмаса, pytest тестті failed деп белгілеп, нақты және күтілген мәндерді көрсетеді.

## 9. Positive Test

`test_validate_comment_data_accepts_valid_input` толық әрі дұрыс мәтін, 1–5 шегіндегі рейтинг берілгенде функция валидациядан сәтті өтіп, тазартылған деректі қайтаруын тексереді. Қосымша позитивті edge жағдайлар рейтингтің ең төменгі `1` және ең жоғарғы `5` мәндерін қамтиды.

## 10. Negative Test

Parametrized теріс тест бос мәтінді, тек бос орыннан тұратын мәтінді, 10 таңбадан қысқа мәтінді, шектен тыс рейтингті, санға түрленбейтін рейтингті және қате типті мәтінді қамтиды. Күтілетін нәтиже: `False`, тиісті қате кілті және `None` дерек мәні.

## 11. Edge Case

Шеткі жағдайлар:

- рейтингтің төменгі және жоғарғы рұқсат етілген мәндері: `1` және `5`;
- бос жол және бос орындар ғана берілген жол;
- ең аз ұзындыққа жетпейтін мәтін;
- `text=None` және `data=None` кірістері.

Қазіргі кодта соңғы екі типтік жағдай штаттық валидация нәтижесінің орнына exception тудыруы ықтимал. 17-тармақтағы түзету осыны өңдейді.

## 12. Exception Test

`test_get_comments_propagates_unexpected_model_exception` модельден әдейі `RuntimeError` тудырып, сервис оны жасырып қалмай жоғарыға таратуын тексереді:

```python
with pytest.raises(RuntimeError, match='database failure'):
    comment_service.CommentService.get_comments()
```

Бұл тест exception-ды күтеді және қате хабарламасының күтілген мәтінін де тексереді.

## 13. Parametrization

`pytest.mark.parametrize` бір тест функциясын көптеген деректермен қайталап іске қосады. Бұл есепте ол жарамсыз валидация кірістерін, рейтинг шекараларын және екі модерация әдісін тексереді. Осылайша, әр жағдай үшін қайталанатын тест функцияларын жазудың қажеті жоқ.

## 14. Fixture жасау

`valid_comment_data` fixture дұрыс пікір дерегін қайтарады. Pytest fixture атауын тест функциясының параметрі ретінде көргенде, оны автоматты түрде дайындап береді:

```python
@pytest.fixture
def valid_comment_data():
    return {'text': 'Кофе өте дәмді болды!', 'rating': 5}
```

`monkeypatch` — pytest-тің кіріктірілген fixture-і; ол тест үшін модель әдістерін уақытша алмастырып, нақты дерекқорды шақырмауға мүмкіндік береді.

## 15. Тестілерді іске қосу

Backend ішінен толық suite-ті verbose режимде орындау:

```bash
cd backend
python -m pytest tests/test_comment_service.py -v
```

Қысқаша орындау:

```bash
python -m pytest -q
```

Тек валидация тесттерін орындау:

```bash
python -m pytest tests/test_comment_service.py -k validate -q
```

## 16. Failed тестілерді анықтау

Түзетуге дейін орындалған команда: `.venv/bin/python -m pytest tests/test_comment_service.py -q` (`backend` директориясынан). Нәтиже: **14 passed, 2 failed**.

Сәтсіз болған екі параметрленген жағдай:

- `data={'text': None, 'rating': 5}` — `AttributeError: 'NoneType' object has no attribute 'strip'`.
- `data=None` — `AttributeError: 'NoneType' object has no attribute 'get'`.

Екі қате де assert сәйкессіздігі емес, функцияның кіріс типін тексермей `.get()` және `.strip()` шақыруынан туындады. Алғашқыда жүйелік Python ортасында Flask болмағандықтан импорт өтпеді; мәселе тәуелділіктерді `backend/.venv` ішіне орнату арқылы шешілді.

## 17. Қате кодты түзету

`backend/app/services/comment_service.py` ішіндегі `validate_comment_data` әдісі түзетілді: `.get()` пен `.strip()` шақырмас бұрын кіріс пен мәтін типі тексеріледі. Енгізілген логика:

```python
        if not isinstance(data, dict):
            return False, 'comment_text_required', None

        text = data.get('text', '')
        if not isinstance(text, str):
            return False, 'comment_text_required', None
        text = text.strip()
        rating = data.get('rating', 5)
```

Бос мәтін мен рейтинг тексерулері өзгеріссіз қалды. Енді `None` немесе мәтін орнына басқа тип берілгенде exception орнына `(False, 'comment_text_required', None)` қайтарылады. `lang` параметрі қазіргі функцияда қолданылмайды және оның API-ы өзгертілмеді.

## 18. Тестілерді қайта орындау (Retest)

17-тармақтағы түзетуден кейін сол test suite-ті қайта орындаңыз:

```bash
cd backend
python -m pytest tests/test_comment_service.py -v
```

Нақты retest командасы: `.venv/bin/python -m pytest tests/test_comment_service.py -q` (`backend` директориясынан). Нәтиже: **16 passed in 0.12s**. Толық pytest discovery (`.venv/bin/python -m pytest -q`) де **16 passed in 0.12s** нәтижесін берді.

## 19. Coverage есептеу және талдау

Coverage пен HTML есепті жасау:

```bash
cd backend
python -m pytest --cov=app.services.comment_service --cov-report=term-missing --cov-report=html
```

Орындалған coverage нәтижесі:

```text
Name                              Stmts   Miss  Cover   Missing
app/services/comment_service.py      49      4    92%   61, 66, 71, 86
TOTAL                                49      4    92%
16 passed
```

Coverage **92%**: модульдің 49 операторынан 45 орындалды, 4 оператор орындалмады. Қамтылмаған жолдар `create_comment`, `get_pending_comments`, `get_all_comments_for_admin` және `delete_comment` әдістеріне сәйкес келеді. HTML есеп `backend/htmlcov/index.html` жолында жасалды. Тесттерде модель әдістері mock жасалғандықтан, SQLite сұраулары қамтылмайды; оларды тексеру үшін интеграциялық тесттер қажет.

## 20. Нәтижелерді рәсімдеу және қорытынды

Орындалған тестілеудің қорытындысы:

| Көрсеткіш | Нақты нәтиже |
|---|---|
| Python | 3.13.5 |
| Pytest | 9.1.1 |
| Pytest-cov | 7.1.0 |
| Түзетуге дейін | 14 passed, 2 failed |
| Анықталған ақау | `data` және `text` түрі тексерілмегендіктен екі `AttributeError` |
| Енгізілген түзету | Сөздік пен мәтін типін алдын ала тексеру |
| Retest және толық discovery | 16 passed |
| Coverage | 92% (49 оператор, 4 қамтылмаған) |
| Қамтылмаған әдістер | `create_comment`, `get_pending_comments`, `get_all_comments_for_admin`, `delete_comment` |

Автоматтандырылған unit test suite `backend/tests/test_comment_service.py` файлына енгізілді. Алғашқы тесттер екі қатені анықтады; `validate_comment_data` әдісіндегі кіріс тексеруі түзетілгеннен кейін 16 тест сәтті өтті. Coverage — 92%. Қамтылмаған төрт сервис әдісіне тест қосу келесі жақсарту қадамы болады.
