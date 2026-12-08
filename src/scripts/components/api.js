const cohortId = import.meta.env.VITE_MESTO_COHORT_ID?.trim();
const token = import.meta.env.VITE_MESTO_TOKEN?.trim();

const getResponseData = async (res) => {
  if (res.ok) {
    return res.json();
  }

  let message = `Ошибка API: ${res.status}`;

  try {
    const data = await res.json();

    if (data.message) {
      message = data.message;
    }
  } catch {
    // Сервер мог вернуть ответ без JSON.
  }

  throw new Error(message);
};

const request = (endpoint, options = {}) => {
  const missingSettings = [];

  if (!cohortId) {
    missingSettings.push("VITE_MESTO_COHORT_ID");
  }

  if (!token) {
    missingSettings.push("VITE_MESTO_TOKEN");
  }

  if (missingSettings.length > 0) {
    return Promise.reject(
      new Error(
        `Не настроено подключение к API Mesto. Добавьте ${missingSettings.join(
          " и "
        )} в файл .env.local и перезапустите проект.`
      )
    );
  }

  return fetch(`https://mesto.nomoreparties.co/v1/${cohortId}${endpoint}`, {
    ...options,
    headers: {
      authorization: token,
      "Content-Type": "application/json",
      ...options.headers,
    },
  }).then(getResponseData);
};

export const getUserInfo = () => {
  return request("/users/me");
};

export const getCardList = () => {
  return request("/cards");
};

export const setUserInfo = ({ name, about }) => {
  return request("/users/me", {
    method: "PATCH",
    body: JSON.stringify({
      name,
      about,
    }),
  });
};

export const setUserAvatar = ({ avatar }) => {
  return request("/users/me/avatar", {
    method: "PATCH",
    body: JSON.stringify({
      avatar,
    }),
  });
};

export const addCard = ({ name, link }) => {
  return request("/cards", {
    method: "POST",
    body: JSON.stringify({
      name,
      link,
    }),
  });
};

export const deleteCardById = (cardId) => {
  return request(`/cards/${cardId}`, {
    method: "DELETE",
  });
};

export const changeLikeCardStatus = (cardId, isLiked) => {
  return request(`/cards/likes/${cardId}`, {
    method: isLiked ? "DELETE" : "PUT",
  });
};
