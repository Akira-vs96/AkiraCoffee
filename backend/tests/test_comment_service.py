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
