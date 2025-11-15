import logging
from contextlib import closing
from datetime import datetime

from app.utils.database import get_db_connection


logger = logging.getLogger(__name__)

class Comment:
    @staticmethod
    def _serialize(row):
        return {
            'id': row['id'],
            'user_id': row['user_id'],
            'username': row['username'],
            'text': row['text'],
            'rating': row['rating'],
            'status': row['status'],
            'created_at': row['created_at']
        }

    @staticmethod
    def create(user_id, username, text, rating):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''
                    INSERT INTO comments (user_id, username, text, rating, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ''',
                    (user_id, username, text, rating, 'approved', datetime.now())
                )
                conn.commit()
            return True
        except Exception:
            logger.exception("Comment creation error")
            return False

    @staticmethod
    def get_all(limit=None, filter_by='all'):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()

                query = '''
                    SELECT id, user_id, username, text, rating, status, created_at 
                    FROM comments 
                    WHERE status = 'approved'
                '''

                if filter_by == 'best':
                    query += ' AND rating >= 4'
                elif filter_by == 'positive':
                    query += ' AND rating >= 3'
                elif filter_by == 'negative':
                    query += ' AND rating <= 2'

                query += ' ORDER BY rating DESC, created_at DESC'

                if limit:
                    query += ' LIMIT ?'
                    cursor.execute(query, (limit,))
                else:
                    cursor.execute(query)

                return [Comment._serialize(row) for row in cursor.fetchall()]
        except Exception:
            logger.exception("Error getting comments")
            return []

    @staticmethod
    def get_pending():
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    SELECT id, user_id, username, text, rating, status, created_at 
                    FROM comments 
                    WHERE status = 'pending'
                    ORDER BY created_at DESC
                ''')
                return [Comment._serialize(row) for row in cursor.fetchall()]
        except Exception:
            logger.exception("Error getting pending comments")
            return []

    @staticmethod
    def update_status(comment_id, status):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    '''
                    UPDATE comments 
                    SET status = ? 
                    WHERE id = ?
                    ''',
                    (status, comment_id)
                )
                conn.commit()
            return True
        except Exception:
            logger.exception("Error updating comment status for %s", comment_id)
            return False

    @staticmethod
    def delete(comment_id):
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()
                cursor.execute('DELETE FROM comments WHERE id = ?', (comment_id,))
                conn.commit()
            return True
        except Exception:
            logger.exception("Error deleting comment %s", comment_id)
            return False

    @staticmethod
    def get_stats():
        try:
            with closing(get_db_connection()) as conn:
                cursor = conn.cursor()

                cursor.execute('SELECT COUNT(*) AS total FROM comments WHERE status = "approved"')
                total_row = cursor.fetchone()
                total = total_row['total'] if total_row else 0

                cursor.execute('SELECT AVG(rating) AS avg_rating FROM comments WHERE status = "approved"')
                avg_row = cursor.fetchone()
                avg_rating = avg_row['avg_rating'] if avg_row and avg_row['avg_rating'] is not None else 0

                cursor.execute('SELECT rating, COUNT(*) AS count FROM comments WHERE status = "approved" GROUP BY rating')
                rating_stats = {row['rating']: row['count'] for row in cursor.fetchall()}

                return {
                    'total': total,
                    'average_rating': round(avg_rating, 1) if avg_rating else 0,
                    'rating_stats': rating_stats
                }
        except Exception:
            logger.exception("Error getting comment stats")
            return {'total': 0, 'average_rating': 0, 'rating_stats': {}}