import random
from locust import HttpUser, task, between, SequentialTaskSet

class UserBehavior(SequentialTaskSet):
    def on_start(self):
        """Метод вызывается при старте виртуального пользователя (один раз)"""
        self.username = f"user_{random.randint(1000, 9999)}"
        self.password = "LoadTest@123"
        self.email = f"{self.username}@example.com"
        self.register()

    def register(self):
        """Регистрация нового пользователя"""
        self.client.post("/api/auth/register", json={
            "username": self.username,
            "email": self.email,
            "password": self.password,
            "confirm_password": self.password
        })

    @task(1)
    def login(self):
        """Вход в систему"""
        self.client.post("/api/auth/login", json={
            "username": self.username,
            "password": self.password
        })

    @task(3)
    def view_menu(self):
        """Просмотр меню (самый частый запрос)"""
        self.client.get("/api/orders/menu")

    @task(1)
    def check_auth(self):
        """Проверка статуса авторизации"""
        self.client.get("/api/auth/check-auth")

    @task(2)
    def logout_and_login_again(self):
        """Имитация выхода и повторного входа"""
        self.client.post("/api/auth/logout")
        self.login()

class WebsiteUser(HttpUser):
    tasks = [UserBehavior]
    wait_time = between(1, 5)  # Ожидание между задачами от 1 до 5 секунд
