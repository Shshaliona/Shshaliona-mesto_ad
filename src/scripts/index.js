/*
  Файл index.js является точкой входа в наше приложение
  и только он должен содержать логику инициализации нашего приложения
  используя при этом импорты из других файлов

  Из index.js не допускается что то экспортировать
*/

import {
  addCard,
  changeLikeCardStatus,
  deleteCardById,
  getCardList,
  getUserInfo,
  setUserAvatar,
  setUserInfo,
} from "./components/api.js";
import {
  createCardElement,
  deleteCard,
  isCardLiked,
  setCardLikes,
} from "./components/card.js";
import {
  openModalWindow,
  closeModalWindow,
  setCloseModalWindowEventListeners,
} from "./components/modal.js";
import { enableValidation, clearValidation } from "./components/validation.js";

const validationSettings = {
  formSelector: ".popup__form",
  inputSelector: ".popup__input",
  submitButtonSelector: ".popup__button",
  inactiveButtonClass: "popup__button_disabled",
  inputErrorClass: "popup__input_type_error",
  errorClass: "popup__error_visible",
};

// DOM узлы
const placesWrap = document.querySelector(".places__list");
const profileFormModalWindow = document.querySelector(".popup_type_edit");
const profileForm = profileFormModalWindow.querySelector(".popup__form");
const profileTitleInput = profileForm.querySelector(".popup__input_type_name");
const profileDescriptionInput = profileForm.querySelector(
  ".popup__input_type_description"
);

const cardFormModalWindow = document.querySelector(".popup_type_new-card");
const cardForm = cardFormModalWindow.querySelector(".popup__form");
const cardNameInput = cardForm.querySelector(".popup__input_type_card-name");
const cardLinkInput = cardForm.querySelector(".popup__input_type_url");

const imageModalWindow = document.querySelector(".popup_type_image");
const imageElement = imageModalWindow.querySelector(".popup__image");
const imageCaption = imageModalWindow.querySelector(".popup__caption");

const openProfileFormButton = document.querySelector(".profile__edit-button");
const openCardFormButton = document.querySelector(".profile__add-button");
const logoElement = document.querySelector(".header__logo");

const profileTitle = document.querySelector(".profile__title");
const profileDescription = document.querySelector(".profile__description");
const profileAvatar = document.querySelector(".profile__image");

const avatarFormModalWindow = document.querySelector(".popup_type_edit-avatar");
const avatarForm = avatarFormModalWindow.querySelector(".popup__form");
const avatarInput = avatarForm.querySelector(".popup__input");

const removeCardModalWindow = document.querySelector(".popup_type_remove-card");
const removeCardForm = removeCardModalWindow.querySelector(".popup__form");

const cardInfoModalWindow = document.querySelector(".popup_type_info");
const cardInfoModalTitle = cardInfoModalWindow.querySelector(".popup__title");
const cardInfoModalInfoList = cardInfoModalWindow.querySelector(".popup__info");
const cardInfoModalText = cardInfoModalWindow.querySelector(".popup__text");
const cardInfoModalUserList = cardInfoModalWindow.querySelector(".popup__list");

const infoDefinitionTemplate = document.querySelector(
  "#popup-info-definition-template"
);
const infoUserPreviewTemplate = document.querySelector(
  "#popup-info-user-preview-template"
);

const imageLoadErrorMessage = "Ссылка должна вести на изображение";

let currentUserId = null;
let selectedCardId = null;
let selectedCardElement = null;
let logoClickTimer = null;

const renderLoading = (buttonElement, isLoading, loadingText) => {
  if (isLoading) {
    buttonElement.dataset.defaultText = buttonElement.textContent.trim();
    buttonElement.dataset.wasDisabled = buttonElement.disabled;
    buttonElement.textContent = loadingText;
    buttonElement.disabled = true;
  } else {
    buttonElement.textContent = buttonElement.dataset.defaultText;
    buttonElement.disabled =
      buttonElement.dataset.wasDisabled === "true" ||
      buttonElement.classList.contains(validationSettings.inactiveButtonClass);
    delete buttonElement.dataset.defaultText;
    delete buttonElement.dataset.wasDisabled;
  }
};

const checkImageLoad = (link) => {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(link);
    image.onerror = () => reject(new Error(imageLoadErrorMessage));
    image.src = link;
  });
};

const setInputAsyncError = (inputElement, errorMessage) => {
  inputElement.dataset.asyncError = "true";
  inputElement.setCustomValidity(errorMessage);
  inputElement.dispatchEvent(new Event("validation:update", { bubbles: true }));
};

const clearInputAsyncError = (inputElement) => {
  delete inputElement.dataset.asyncError;
  inputElement.setCustomValidity("");
};

const renderCardsMessage = (message) => {
  placesWrap.textContent = "";

  if (!message) {
    return;
  }

  const messageElement = document.createElement("li");
  messageElement.classList.add("places__message");
  messageElement.textContent = message;
  placesWrap.append(messageElement);
};

const renderInfoLoading = (title) => {
  cardInfoModalTitle.textContent = title;
  cardInfoModalInfoList.textContent = "";
  cardInfoModalText.textContent = "Загрузка...";
  cardInfoModalUserList.textContent = "";
  openModalWindow(cardInfoModalWindow);
};

const renderUserInfo = ({ name, about, avatar }) => {
  profileTitle.textContent = name;
  profileDescription.textContent = about;
  profileAvatar.style.backgroundImage = `url(${avatar})`;
};

const formatDate = (date) =>
  date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const createInfoString = (term, description) => {
  const infoElement = infoDefinitionTemplate
    .content.querySelector(".popup__info-item")
    .cloneNode(true);

  infoElement.querySelector(".popup__info-term").textContent = term;
  infoElement.querySelector(".popup__info-description").textContent =
    description;

  return infoElement;
};

const createUserBadge = (name) => {
  const userElement = infoUserPreviewTemplate
    .content.querySelector(".popup__list-item")
    .cloneNode(true);

  userElement.textContent = name;

  return userElement;
};

const getCardsByUser = (cards) => {
  return cards.reduce((users, card) => {
    const user = users.get(card.owner._id) ?? {
      name: card.owner.name,
      count: 0,
    };

    user.count += 1;
    users.set(card.owner._id, user);

    return users;
  }, new Map());
};

const renderCard = (data, container, renderMethod = "append") => {
  const cardElement = createCardElement(data, currentUserId, {
    onPreviewPicture: handlePreviewPicture,
    onLikeCard: handleLikeCard,
    onDeleteCard: handleDeleteCard,
    onInfoCard: handleInfoCard,
  });

  container[renderMethod](cardElement);
};

const handlePreviewPicture = ({ name, link }) => {
  imageElement.src = "";
  imageElement.alt = "";
  imageCaption.textContent = "Загрузка...";
  openModalWindow(imageModalWindow);

  imageElement.onload = () => {
    imageElement.alt = name;
    imageCaption.textContent = name;
  };

  imageElement.onerror = () => {
    imageElement.alt = "";
    imageCaption.textContent = "Не удалось загрузить изображение";
  };

  imageElement.src = link;
};

const handleProfileFormSubmit = (evt) => {
  evt.preventDefault();
  const submitButton = evt.submitter;

  renderLoading(submitButton, true, "Сохранение...");
  setUserInfo({
    name: profileTitleInput.value,
    about: profileDescriptionInput.value,
  })
    .then((userData) => {
      renderUserInfo(userData);
      closeModalWindow(profileFormModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      renderLoading(submitButton, false);
    });
};

const handleAvatarFormSubmit = (evt) => {
  evt.preventDefault();
  const submitButton = evt.submitter;

  renderLoading(submitButton, true, "Сохранение...");
  checkImageLoad(avatarInput.value)
    .then(() =>
      setUserAvatar({
        avatar: avatarInput.value,
      })
    )
    .then((userData) => {
      renderUserInfo(userData);
      closeModalWindow(avatarFormModalWindow);
      avatarForm.reset();
    })
    .catch((err) => {
      if (err.message === imageLoadErrorMessage) {
        setInputAsyncError(avatarInput, imageLoadErrorMessage);
        return;
      }

      console.log(err);
    })
    .finally(() => {
      renderLoading(submitButton, false);
    });
};

const handleCardFormSubmit = (evt) => {
  evt.preventDefault();
  const submitButton = evt.submitter;

  renderLoading(submitButton, true, "Создание...");
  checkImageLoad(cardLinkInput.value)
    .then(() =>
      addCard({
        name: cardNameInput.value,
        link: cardLinkInput.value,
      })
    )
    .then((cardData) => {
      renderCard(cardData, placesWrap, "prepend");
      closeModalWindow(cardFormModalWindow);
      cardForm.reset();
    })
    .catch((err) => {
      if (err.message === imageLoadErrorMessage) {
        setInputAsyncError(cardLinkInput, imageLoadErrorMessage);
        return;
      }

      console.log(err);
    })
    .finally(() => {
      renderLoading(submitButton, false);
    });
};

const handleLikeCard = (cardData, cardElement) => {
  const likeButton = cardElement.querySelector(".card__like-button");

  likeButton.disabled = true;
  changeLikeCardStatus(cardData._id, isCardLiked(cardData, currentUserId))
    .then((updatedCardData) => {
      cardData.likes = updatedCardData.likes;
      setCardLikes(cardElement, cardData, currentUserId);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      likeButton.disabled = false;
    });
};

const handleDeleteCard = (cardId, cardElement) => {
  selectedCardId = cardId;
  selectedCardElement = cardElement;
  openModalWindow(removeCardModalWindow);
};

const handleRemoveCardFormSubmit = (evt) => {
  evt.preventDefault();
  const submitButton = evt.submitter;

  renderLoading(submitButton, true, "Удаление...");
  deleteCardById(selectedCardId)
    .then(() => {
      deleteCard(selectedCardElement);
      closeModalWindow(removeCardModalWindow);
      selectedCardId = null;
      selectedCardElement = null;
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      renderLoading(submitButton, false);
    });
};

const handleInfoCard = (cardId) => {
  renderInfoLoading("Информация о карточке");

  getCardList()
    .then((cards) => {
      const cardData = cards.find((card) => card._id === cardId);

      if (!cardData) {
        cardInfoModalText.textContent = "Карточка не найдена";
        return;
      }

      cardInfoModalTitle.textContent = "Информация о карточке";
      cardInfoModalInfoList.textContent = "";
      cardInfoModalText.textContent = "Лайкнули:";
      cardInfoModalUserList.textContent = "";

      cardInfoModalInfoList.append(
        createInfoString("Описание:", cardData.name),
        createInfoString(
          "Дата создания:",
          formatDate(new Date(cardData.createdAt))
        ),
        createInfoString("Владелец:", cardData.owner.name),
        createInfoString("Количество лайков:", cardData.likes.length)
      );

      cardData.likes.forEach((user) => {
        cardInfoModalUserList.append(createUserBadge(user.name));
      });

      openModalWindow(cardInfoModalWindow);
    })
    .catch((err) => {
      console.log(err);
      cardInfoModalText.textContent = "Не удалось загрузить данные";
    });
};

const handleUsersStatsClick = () => {
  renderInfoLoading("Статистика пользователей");

  getCardList()
    .then((cards) => {
      const cardsByUser = getCardsByUser(cards);
      const users = Array.from(cardsByUser.values());
      const maxCardsCount = users.length
        ? Math.max(...users.map((user) => user.count))
        : 0;

      cardInfoModalTitle.textContent = "Статистика пользователей";
      cardInfoModalInfoList.textContent = "";
      cardInfoModalText.textContent = "Все пользователи:";
      cardInfoModalUserList.textContent = "";

      cardInfoModalInfoList.append(
        createInfoString("Всего карточек:", cards.length),
        createInfoString(
          "Первая создана:",
          cards.length
            ? formatDate(new Date(cards[cards.length - 1].createdAt))
            : "Нет данных"
        ),
        createInfoString(
          "Последняя создана:",
          cards.length ? formatDate(new Date(cards[0].createdAt)) : "Нет данных"
        ),
        createInfoString("Всего пользователей:", users.length),
        createInfoString("Максимум карточек от одного:", maxCardsCount)
      );

      users.forEach((user) => {
        cardInfoModalUserList.append(createUserBadge(user.name));
      });

      openModalWindow(cardInfoModalWindow);
    })
    .catch((err) => {
      console.log(err);
      cardInfoModalText.textContent = "Не удалось загрузить данные";
    });
};

const handleCardsStatsClick = () => {
  renderInfoLoading("Статистика карточек");

  getCardList()
    .then((cards) => {
      const likesByOwner = cards.reduce((owners, card) => {
        const owner = owners.get(card.owner._id) ?? {
          name: card.owner.name,
          likesCount: 0,
        };

        owner.likesCount += card.likes.length;
        owners.set(card.owner._id, owner);

        return owners;
      }, new Map());
      const owners = Array.from(likesByOwner.values());
      const totalLikes = cards.reduce(
        (likesCount, card) => likesCount + card.likes.length,
        0
      );
      const likesChampion = owners.reduce(
        (champion, owner) =>
          owner.likesCount > champion.likesCount ? owner : champion,
        { name: "Нет данных", likesCount: 0 }
      );
      const popularCards = [...cards]
        .sort(
          (firstCard, secondCard) =>
            secondCard.likes.length - firstCard.likes.length
        )
        .slice(0, 3);

      cardInfoModalTitle.textContent = "Статистика карточек";
      cardInfoModalInfoList.textContent = "";
      cardInfoModalText.textContent = "Популярные карточки:";
      cardInfoModalUserList.textContent = "";

      cardInfoModalInfoList.append(
        createInfoString("Всего пользователей:", owners.length),
        createInfoString("Всего лайков:", totalLikes),
        createInfoString(
          "Максимально лайков от одного:",
          likesChampion.likesCount
        ),
        createInfoString("Чемпион лайков:", likesChampion.name)
      );

      popularCards.forEach((card) => {
        cardInfoModalUserList.append(createUserBadge(card.name));
      });

      openModalWindow(cardInfoModalWindow);
    })
    .catch((err) => {
      console.log(err);
      cardInfoModalText.textContent = "Не удалось загрузить данные";
    });
};

const handleLogoClick = () => {
  clearTimeout(logoClickTimer);
  logoClickTimer = setTimeout(() => {
    handleUsersStatsClick();
    logoClickTimer = null;
  }, 250);
};

const handleLogoDoubleClick = () => {
  clearTimeout(logoClickTimer);
  logoClickTimer = null;
  handleCardsStatsClick();
};

// EventListeners
profileForm.addEventListener("submit", handleProfileFormSubmit);
cardForm.addEventListener("submit", handleCardFormSubmit);
avatarForm.addEventListener("submit", handleAvatarFormSubmit);
removeCardForm.addEventListener("submit", handleRemoveCardFormSubmit);
logoElement.addEventListener("click", handleLogoClick);
logoElement.addEventListener("dblclick", handleLogoDoubleClick);
avatarInput.addEventListener("input", () => clearInputAsyncError(avatarInput));
cardLinkInput.addEventListener("input", () =>
  clearInputAsyncError(cardLinkInput)
);

openProfileFormButton.addEventListener("click", () => {
  profileTitleInput.value = profileTitle.textContent;
  profileDescriptionInput.value = profileDescription.textContent;
  clearValidation(profileForm, validationSettings);
  openModalWindow(profileFormModalWindow);
});

profileAvatar.addEventListener("click", () => {
  avatarForm.reset();
  clearValidation(avatarForm, validationSettings);
  openModalWindow(avatarFormModalWindow);
});

openCardFormButton.addEventListener("click", () => {
  cardForm.reset();
  clearValidation(cardForm, validationSettings);
  openModalWindow(cardFormModalWindow);
});

//настраиваем обработчики закрытия попапов
const allPopups = document.querySelectorAll(".popup");
allPopups.forEach((popup) => {
  setCloseModalWindowEventListeners(popup);
});

enableValidation(validationSettings);

renderCardsMessage("Загрузка...");
Promise.all([getCardList(), getUserInfo()])
  .then(([cards, userData]) => {
    currentUserId = userData._id;
    renderUserInfo(userData);
    renderCardsMessage("");
    cards.forEach((cardData) => {
      renderCard(cardData, placesWrap);
    });
  })
  .catch((err) => {
    console.error("Не удалось загрузить данные Mesto:", err);
    renderCardsMessage(
      err instanceof Error ? err.message : "Не удалось загрузить карточки"
    );
  });
