import defaultAvatar from "../images/avatar.jpg";
import { initialCards } from "./cards.js";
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
  formSelector: ".popup__form[data-validate]",
  inputSelector: ".popup__input",
  submitButtonSelector: ".popup__button",
  inactiveButtonClass: "popup__button_disabled",
  inputErrorClass: "popup__input_type_error",
  errorIdSuffix: "-error",
  updateEvent: "validation:update",
  errorClass: "popup__error_visible",
};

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

const localUserId = "local";
const localCards = new Map();
let user = {
  _id: localUserId,
  name: "Жак-Ив Кусто",
  about: "Исследователь океана",
  avatar: defaultAvatar,
};
let selectedCard;
let logoClickTimer;
let infoRequestId = 0;
let nextLocalCardId = 0;

const renderLoading = (button, loadingText) => {
  const defaultText = button.textContent;
  const inputs = button.form.querySelectorAll(validationSettings.inputSelector);

  button.textContent = loadingText;
  button.disabled = true;
  inputs.forEach((input) => {
    input.readOnly = true;
  });

  return () => {
    inputs.forEach((input) => {
      input.readOnly = false;
    });
    button.textContent = defaultText;
    button.disabled = button.classList.contains(
      validationSettings.inactiveButtonClass
    );
  };
};

const showFormError = (form, message) => {
  form.querySelector(".popup__status").textContent = message;
};

const openForm = (form, popup, prepareForm) => {
  const button = form.querySelector(validationSettings.submitButtonSelector);

  if (button.disabled && !button.classList.contains(validationSettings.inactiveButtonClass)) {
    return;
  }

  prepareForm();
  showFormError(form, "");
  clearValidation(form, validationSettings);
  openModalWindow(popup);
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
  inputElement.setCustomValidity(errorMessage);
  inputElement.dispatchEvent(new Event(validationSettings.updateEvent));
};

const showCardsMessage = (message) => {
  let messageElement = placesWrap.querySelector(".places__message");

  if (!messageElement) {
    messageElement = document.createElement("li");
    messageElement.classList.add("places__message");
    messageElement.setAttribute("role", "status");
    placesWrap.append(messageElement);
  }

  messageElement.textContent = message;
};

const renderInfoLoading = (title) => {
  cardInfoModalTitle.textContent = title;
  cardInfoModalInfoList.textContent = "";
  cardInfoModalText.textContent = "Загрузка...";
  cardInfoModalUserList.textContent = "";
  openModalWindow(cardInfoModalWindow);
  return ++infoRequestId;
};

const renderUserInfo = (userData) => {
  user = userData;
  const { name, about, avatar } = user;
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
  const ownerId = localCards.has(data._id) ? localUserId : user._id;
  const cardElement = createCardElement(data, ownerId, {
    onPreviewPicture: handlePreviewPicture,
    onLikeCard: handleLikeCard,
    onDeleteCard: handleDeleteCard,
    onInfoCard: handleInfoCard,
  });

  container[renderMethod](cardElement);
};

const handlePreviewPicture = ({ name, link }) => {
  imageElement.removeAttribute("src");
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

const saveForm = async (evt, popup, loadingText, save, imageInput) => {
  if (evt.defaultPrevented) {
    return;
  }

  evt.preventDefault();
  const form = evt.currentTarget;
  const button = form.querySelector(validationSettings.submitButtonSelector);

  if (button.disabled) {
    return;
  }

  showFormError(form, "");
  const finishLoading = renderLoading(button, loadingText);

  let imageError;
  try {
    await save();
    closeModalWindow(popup);
    form.reset();
    if (form.matches(validationSettings.formSelector)) {
      clearValidation(form, validationSettings);
    }
  } catch (error) {
    if (imageInput && error.message === imageLoadErrorMessage) {
      imageError = error.message;
    } else {
      showFormError(form, "Не удалось выполнить действие. Попробуйте ещё раз.");
    }
  } finally {
    finishLoading();
  }

  if (imageError) {
    setInputAsyncError(imageInput, imageError);
  }
};

const handleProfileFormSubmit = (evt) =>
  saveForm(evt, profileFormModalWindow, "Сохранение...", async () => {
    const changes = {
      name: profileTitleInput.value,
      about: profileDescriptionInput.value,
    };

    await userReady;
    renderUserInfo(
      user._id === localUserId
        ? { ...user, ...changes }
        : await setUserInfo(changes)
    );
  });

const handleAvatarFormSubmit = (evt) =>
  saveForm(evt, avatarFormModalWindow, "Сохранение...", async () => {
    const changes = { avatar: await checkImageLoad(avatarInput.value) };

    await userReady;
    renderUserInfo(
      user._id === localUserId
        ? { ...user, ...changes }
        : await setUserAvatar(changes)
    );
  }, avatarInput);

const createLocalCard = (data) => {
  const card = {
    ...data,
    _id: `local-${nextLocalCardId++}`,
    owner: { _id: localUserId, name: user.name },
    likes: [],
  };

  localCards.set(card._id, card);
  return card;
};

const handleCardFormSubmit = (evt) =>
  saveForm(evt, cardFormModalWindow, "Создание...", async () => {
    const data = {
      name: cardNameInput.value,
      link: await checkImageLoad(cardLinkInput.value),
    };

    await userReady;
    const card = user._id === localUserId
      ? createLocalCard({ ...data, createdAt: new Date().toISOString() })
      : await addCard(data);

    renderCard(card, placesWrap, "prepend");
  }, cardLinkInput);

const handleLikeCard = async (cardData, cardElement) => {
  const likeButton = cardElement.querySelector(".card__like-button");
  const isLocalCard = localCards.has(cardData._id);
  const viewerId = isLocalCard ? localUserId : user._id;
  const liked = isCardLiked(cardData, viewerId);

  likeButton.disabled = true;
  try {
    if (isLocalCard) {
      cardData.likes = liked ? [] : [{ _id: localUserId, name: user.name }];
    } else {
      const updatedCardData = await changeLikeCardStatus(cardData._id, liked);
      cardData.likes = updatedCardData.likes;
    }
    setCardLikes(cardElement, cardData, viewerId);
  } catch {
    showCardsMessage("Не удалось обновить лайк. Попробуйте ещё раз.");
  } finally {
    likeButton.disabled = false;
  }
};

const handleDeleteCard = (cardId, cardElement) => {
  if (removeCardForm.querySelector(validationSettings.submitButtonSelector).disabled) {
    return;
  }

  selectedCard = { cardId, cardElement };
  showFormError(removeCardForm, "");
  openModalWindow(removeCardModalWindow);
};

const handleRemoveCardFormSubmit = (evt) =>
  saveForm(evt, removeCardModalWindow, "Удаление...", async () => {
    const { cardId, cardElement } = selectedCard;

    if (!localCards.delete(cardId)) {
      await deleteCardById(cardId);
    }
    deleteCard(cardElement);
    selectedCard = null;
  });

const handleInfoCard = (cardId) => {
  const requestId = renderInfoLoading("Информация о карточке");

  getVisibleCards()
    .then((cards) => {
      if (requestId !== infoRequestId) {
        return;
      }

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
          cardData.createdAt ? formatDate(new Date(cardData.createdAt)) : "Нет данных"
        ),
        createInfoString("Владелец:", cardData.owner.name),
        createInfoString("Количество лайков:", cardData.likes.length)
      );

      cardData.likes.forEach((user) => {
        cardInfoModalUserList.append(createUserBadge(user.name));
      });

    })
    .catch(() => {
      if (requestId === infoRequestId) {
        cardInfoModalText.textContent = "Не удалось загрузить данные";
      }
    });
};

const handleUsersStatsClick = () => {
  const requestId = renderInfoLoading("Статистика пользователей");

  getVisibleCards()
    .then((cards) => {
      if (requestId !== infoRequestId) {
        return;
      }

      const datedCards = cards
        .filter((card) => card.createdAt)
        .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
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
          datedCards.length
            ? formatDate(new Date(datedCards[datedCards.length - 1].createdAt))
            : "Нет данных"
        ),
        createInfoString(
          "Последняя создана:",
          datedCards.length ? formatDate(new Date(datedCards[0].createdAt)) : "Нет данных"
        ),
        createInfoString("Всего пользователей:", users.length),
        createInfoString("Максимум карточек от одного:", maxCardsCount)
      );

      users.forEach((user) => {
        cardInfoModalUserList.append(createUserBadge(user.name));
      });

    })
    .catch(() => {
      if (requestId === infoRequestId) {
        cardInfoModalText.textContent = "Не удалось загрузить данные";
      }
    });
};

const handleCardsStatsClick = () => {
  const requestId = renderInfoLoading("Статистика карточек");

  getVisibleCards()
    .then((cards) => {
      if (requestId !== infoRequestId) {
        return;
      }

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

    })
    .catch(() => {
      if (requestId === infoRequestId) {
        cardInfoModalText.textContent = "Не удалось загрузить данные";
      }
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

enableValidation(validationSettings);

profileForm.addEventListener("submit", handleProfileFormSubmit);
cardForm.addEventListener("submit", handleCardFormSubmit);
avatarForm.addEventListener("submit", handleAvatarFormSubmit);
removeCardForm.addEventListener("submit", handleRemoveCardFormSubmit);
logoElement.addEventListener("click", handleLogoClick);
logoElement.addEventListener("dblclick", handleLogoDoubleClick);
openProfileFormButton.addEventListener("click", () => {
  openForm(profileForm, profileFormModalWindow, () => {
    profileTitleInput.value = profileTitle.textContent;
    profileDescriptionInput.value = profileDescription.textContent;
  });
});

profileAvatar.addEventListener("click", () => {
  openForm(avatarForm, avatarFormModalWindow, () => avatarForm.reset());
});

openCardFormButton.addEventListener("click", () => {
  openForm(cardForm, cardFormModalWindow, () => cardForm.reset());
});

const allPopups = document.querySelectorAll(".popup");
allPopups.forEach((popup) => {
  setCloseModalWindowEventListeners(popup);
});

renderUserInfo(user);
initialCards.forEach((data) => renderCard(createLocalCard(data), placesWrap));

const userReady = getUserInfo()
  .then(renderUserInfo)
  .catch(() => {});

const remoteCardsReady = getCardList()
  .then(async (cards) => {
    await userReady;

    cards.forEach((card) => {
      renderCard(card, placesWrap);
    });
    return true;
  })
  .catch(() => false);

const getVisibleCards = async () => [
  ...localCards.values(),
  ...((await remoteCardsReady) ? await getCardList() : []),
];
