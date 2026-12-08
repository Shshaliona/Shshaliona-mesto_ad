export const deleteCard = (cardElement) => {
  cardElement.remove();
};

export const isCardLiked = (cardData, currentUserId) => {
  return cardData.likes.some((user) => user._id === currentUserId);
};

export const setCardLikes = (cardElement, cardData, currentUserId) => {
  const likeButton = cardElement.querySelector(".card__like-button");
  const likeCount = cardElement.querySelector(".card__like-count");

  likeCount.textContent = cardData.likes.length;
  likeButton.classList.toggle(
    "card__like-button_is-active",
    isCardLiked(cardData, currentUserId)
  );
};

const getTemplate = () => {
  return document
    .getElementById("card-template")
    .content.querySelector(".card")
    .cloneNode(true);
};

export const createCardElement = (
  data,
  currentUserId,
  { onPreviewPicture, onLikeCard, onDeleteCard, onInfoCard }
) => {
  const cardElement = getTemplate();
  const likeButton = cardElement.querySelector(".card__like-button");
  const deleteButton = cardElement.querySelector(
    ".card__control-button_type_delete"
  );
  const infoButton = cardElement.querySelector(
    ".card__control-button_type_info"
  );
  const cardImage = cardElement.querySelector(".card__image");

  cardImage.src = data.link;
  cardImage.alt = data.name;
  cardElement.querySelector(".card__title").textContent = data.name;
  setCardLikes(cardElement, data, currentUserId);

  if (data.owner._id !== currentUserId) {
    deleteButton.remove();
  }

  if (onLikeCard) {
    likeButton.addEventListener("click", () => onLikeCard(data, cardElement));
  }

  if (onDeleteCard && data.owner._id === currentUserId) {
    deleteButton.addEventListener("click", () =>
      onDeleteCard(data._id, cardElement)
    );
  }

  if (onInfoCard) {
    infoButton.addEventListener("click", () => onInfoCard(data._id));
  }

  if (onPreviewPicture) {
    cardImage.addEventListener("click", () =>
      onPreviewPicture({ name: data.name, link: data.link })
    );
  }

  return cardElement;
};
