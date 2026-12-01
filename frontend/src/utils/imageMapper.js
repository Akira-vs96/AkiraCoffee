// Функция для автоматического определения изображения по названию блюда

// Импортируем все изображения
import americanoImage from '../image/Американо.jpg'
import espressoImage from '../image/Эспрессо.jpg'
import cappuccinoImage from '../image/Капучино.jpg'
import latteImage from '../image/Латте.jpg'
import mochaImage from '../image/Мокка.jpg'
import rafImage from '../image/Раф.png'
import tiramisuImage from '../image/Тирамису.jpg'
import cheesecakeImage from '../image/Чизкейк Нью-Йорк.jpg'
import macaronImage from '../image/Макарун.jpg'
import avocadoToastImage from '../image/Авокадо-тост.jpg'
import croissantImage from '../image/Круассан.jpg'
import salmonSandwichImage from '../image/Сэндвич с лососем.jpg'
import clubSandwichImage from '../image/Клаб-сэндвич.jpg'
import cheesePlateImage from '../image/Сырная тарелка.jpg'

// Маппинг названий блюд на импортированные изображения
const imageMap = {
  // Напитки
  'американо': americanoImage,
  'americano': americanoImage,
  'эспрессо': espressoImage,
  'espresso': espressoImage,
  'капучино': cappuccinoImage,
  'cappuccino': cappuccinoImage,
  'латте': latteImage,
  'latte': latteImage,
  'мокка': mochaImage,
  'mocha': mochaImage,
  'раф': rafImage,
  'raf': rafImage,
  
  // Десерты
  'тирамису': tiramisuImage,
  'tiramisu': tiramisuImage,
  'чизкейк': cheesecakeImage,
  'cheesecake': cheesecakeImage,
  'чизкейк нью-йорк': cheesecakeImage,
  'макарун': macaronImage,
  'macaron': macaronImage,
  'макарон': macaronImage,
  
  // Еда
  'авокадо-тост': avocadoToastImage,
  'авокадо тост': avocadoToastImage,
  'avocado toast': avocadoToastImage,
  'круассан': croissantImage,
  'croissant': croissantImage,
  'сэндвич с лососем': salmonSandwichImage,
  'сэндвич лосось': salmonSandwichImage,
  'salmon sandwich': salmonSandwichImage,
  'клаб-сэндвич': clubSandwichImage,
  'клаб сэндвич': clubSandwichImage,
  'club sandwich': clubSandwichImage,
  'сырная тарелка': cheesePlateImage,
  'cheese plate': cheesePlateImage,
}

// Заглушка для изображений, которые не найдены
const placeholderImage = '/image/placeholder-coffee.jpg'

/**
 * Получает путь к изображению на основе названия блюда
 * @param {string} itemName - Название блюда
 * @param {string} category - Категория блюда (опционально)
 * @returns {string} - Путь к изображению
 */
export function getItemImage(itemName, category = '') {
  if (!itemName) {
    console.warn('getItemImage: itemName is empty')
    return placeholderImage
  }
  
  // Нормализуем название: приводим к нижнему регистру и убираем лишние пробелы
  const normalizedName = itemName.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[.,!?;:]/g, '')
  
  // Ищем точное совпадение
  if (imageMap[normalizedName]) {
    return imageMap[normalizedName]
  }
  
  // Ищем частичное совпадение (проверяем, содержит ли название ключ или наоборот)
  for (const [key, imagePath] of Object.entries(imageMap)) {
    // Убираем дефисы, пробелы и знаки препинания для более гибкого поиска
    const cleanName = normalizedName.replace(/[- ,.!?;:]/g, '').toLowerCase()
    const cleanKey = key.replace(/[- ,.!?;:]/g, '').toLowerCase()
    
    // Проверяем различные варианты совпадений
    if (
      normalizedName === key ||
      normalizedName.includes(key) ||
      key.includes(normalizedName) ||
      cleanName === cleanKey ||
      cleanName.includes(cleanKey) ||
      cleanKey.includes(cleanName)
    ) {
      return imagePath
    }
  }
  
  // Если ничего не найдено, возвращаем заглушку
  console.warn(`Изображение не найдено для: "${itemName}" (нормализовано: "${normalizedName}", категория: "${category}")`)
  return placeholderImage
}

export default getItemImage
