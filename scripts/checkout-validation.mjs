export function validateCheckout({ name = "", email = "", address = "" }) {
  const errors = {};
  const normalizedName = name.trim();
  const normalizedEmail = email.trim();
  const normalizedAddress = address.trim();

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    errors.name = "Введите имя длиной от 2 до 100 символов.";
  }
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    errors.email = "Введите email в формате test@example.com.";
  }
  if (normalizedAddress.length < 5 || normalizedAddress.length > 200) {
    errors.address = "Введите адрес длиной от 5 до 200 символов.";
  }
  return errors;
}
