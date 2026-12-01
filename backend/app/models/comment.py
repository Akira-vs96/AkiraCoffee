import logging
from contextlib import closing

from app.utils.database import get_db_connection

logger = logging.getLogger(__name__)


class Comment:
    @staticmethod
    def _serialize(row):
        return {
            'id': row['id'], 'user_id': row['user_id'], 'username': row['username'],
            'text': row['text'], 'rating': row['rating'], 'status': row['status'],
            'created_at': row['created_at'],
        }

    @staticmethod
    def _select(where='TRUE'):
        return f'''
            SELECT c.id, c.user_id, u.username, c.text, c.rating,
                   c.status_code AS status, c.created_at
            FROM comments c JOIN users u ON u.id = c.user_id
            WHERE {where}
        '''

    @staticmethod
    def create(user_id, username, text, rating):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''INSERT INTO comments (user_id, text, rating, status_code)
                       VALUES (%s, %s, %s, 'approved')''',
                    (user_id, text, rating),
                )
                conn.commit()
            return True
        except Exception:
            logger.exception('Comment creation error')
            return False

    @staticmethod
    def get_all(limit=None, filter_by='all'):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                where = "c.status_code = 'approved'"
                if filter_by == 'best':
                    where += ' AND c.rating >= 4'
                elif filter_by == 'positive':
                    where += ' AND c.rating >= 3'
                elif filter_by == 'negative':
                    where += ' AND c.rating <= 2'
                query = Comment._select(where) + ' ORDER BY c.rating DESC, c.created_at DESC'
                if limit:
                    query += ' LIMIT %s'
                    cursor.execute(query, (limit,))
                else:
                    cursor.execute(query)
                return [Comment._serialize(row) for row in cursor.fetchall()]
        except Exception:
            logger.exception('Error getting comments')
            return []

    @staticmethod
    def get_pending():
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(Comment._select("c.status_code = 'pending'") + ' ORDER BY c.created_at DESC')
                return [Comment._serialize(row) for row in cursor.fetchall()]
        except Exception:
            logger.exception('Error getting pending comments')
            return []

    @staticmethod
    def update_status(comment_id, status):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute('UPDATE comments SET status_code = %s WHERE id = %s', (status, comment_id))
                conn.commit()
                return cursor.rowcount > 0
        except Exception:
            logger.exception('Error updating comment status for %s', comment_id)
            return False

    @staticmethod
    def delete(comment_id):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute('DELETE FROM comments WHERE id = %s', (comment_id,))
                conn.commit()
                return cursor.rowcount > 0
        except Exception:
            logger.exception('Error deleting comment %s', comment_id)
            return False

    @staticmethod
    def get_stats():
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute("SELECT COUNT(*) AS total, COALESCE(AVG(rating), 0) AS avg_rating FROM comments WHERE status_code = 'approved'")
                summary = cursor.fetchone()
                cursor.execute("SELECT rating, COUNT(*) AS count FROM comments WHERE status_code = 'approved' GROUP BY rating")
                return {
                    'total': summary['total'],
                    'average_rating': round(float(summary['avg_rating']), 1),
                    'rating_stats': {row['rating']: row['count'] for row in cursor.fetchall()},
                }
        except Exception:
            logger.exception('Error getting comment stats')
            return {'total': 0, 'average_rating': 0, 'rating_stats': {}}
