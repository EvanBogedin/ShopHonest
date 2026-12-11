#This is Not for this project
import tensorflow as tf
import pandas as pd
import numpy as np
import gensim.downloader as api
from tensorflow.keras.preprocessing.text import Tokenizer
from tensorflow.keras.preprocessing.sequence import pad_sequences
from tensorflow.keras.models import Model
from tensorflow.keras.layers import Input, Embedding, LSTM, Dense, Dropout, Bidirectional, BatchNormalization, Concatenate, Attention, Conv1D, MaxPooling1D
from tensorflow.keras.callbacks import ReduceLROnPlateau, EarlyStopping
from tensorflow.keras.optimizers import Adam
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import accuracy_score

# Fix seed for reproducibility
tf.keras.utils.set_random_seed(42)

# Load dataset
file_path = "/content/processed_data.csv"
data = pd.read_csv(file_path)
X = data['cleaned_text'].values
y = data['label_encoded'].values

# Split dataset into train/val/test
X_train, X_temp, y_train, y_temp = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)
X_val, X_test, y_val, y_test = train_test_split(X_temp, y_temp, test_size=0.5, random_state=42, stratify=y_temp)

# Compute class weights
class_weights = compute_class_weight(class_weight='balanced', classes=np.unique(y_train), y=y_train)
class_weights_dict = {0: class_weights[0] * 1.1, 1: class_weights[1]}

# Tokenization & Padding
max_len = 150
tokenizer = Tokenizer(num_words=5000, oov_token="<OOV>")
tokenizer.fit_on_texts(X_train)

X_train_pad = pad_sequences(tokenizer.texts_to_sequences(X_train), maxlen=max_len, padding='post')
X_val_pad = pad_sequences(tokenizer.texts_to_sequences(X_val), maxlen=max_len, padding='post')
X_test_pad = pad_sequences(tokenizer.texts_to_sequences(X_test), maxlen=max_len, padding='post')

# Extract keyword features
vectorizer = TfidfVectorizer(max_features=100, stop_words="english", ngram_range=(1,2))
X_tfidf = vectorizer.fit_transform(data[data['label_encoded'] == 1]['cleaned_text'])

extra_keywords = ["amazing", "perfect", "best", "awesome", "fantastic", "great", "wonderful", "love", "incredible"]
important_keywords = list(vectorizer.get_feature_names_out()) + extra_keywords

# Compute keyword scores
def keyword_feature(text, keywords):
    return sum(2 if word in keywords else 1 for word in text.split())

data['keyword_score'] = data['cleaned_text'].apply(lambda x: keyword_feature(x, important_keywords))
data['keyword_score_scaled'] = np.log1p(data['keyword_score'])  # Log normalization

# Load pre-trained word embeddings (Fallback to GloVe if FastText fails)
try:
    word_vectors = api.load("fasttext-wiki-news-subwords-300")
except:
    print("FastText download failed, switching to GloVe...")
    word_vectors = api.load("glove-wiki-gigaword-100")

embedding_matrix = np.zeros((5000, word_vectors.vector_size))
for word, i in tokenizer.word_index.items():
    if i < 5000 and word in word_vectors:
        embedding_matrix[i] = word_vectors[word]

# Define CNN + BiLSTM + Attention Model
text_input = Input(shape=(max_len,), name="text_input")

# Make embedding trainable
embedding_layer = Embedding(5000, word_vectors.vector_size, weights=[embedding_matrix], input_length=max_len, trainable=True)
embedding = embedding_layer(text_input)

# CNN Feature Extractor
conv_out = Conv1D(filters=128, kernel_size=5, activation="relu", padding="same")(embedding)
conv_out = MaxPooling1D(pool_size=2)(conv_out)

# BiLSTM with Attention
bilstm_out = Bidirectional(LSTM(128, return_sequences=True, dropout=0.3, recurrent_dropout=0.15))(conv_out)
attention = Attention()([bilstm_out, bilstm_out])

# LSTM (Final sequence modeling layer)
lstm_out = LSTM(96, dropout=0.2, recurrent_dropout=0.1)(attention)

# Keyword feature input
keyword_input = Input(shape=(1,), name="keyword_input")
keyword_dense = Dense(32, activation="relu")(keyword_input)

# Merge text and keyword features
merged = Concatenate()([lstm_out, keyword_dense])
merged = BatchNormalization()(merged)  # Batch Normalization for stable training

# Fully connected layers
dense_out = Dense(128, activation="relu")(merged)
dense_out = Dropout(0.3)(dense_out)
dense_out = Dense(64, activation="relu")(dense_out)
dense_out = Dropout(0.2)(dense_out)
dense_out = Dense(32, activation="relu")(dense_out)
output = Dense(1, activation="sigmoid")(dense_out)

# Build and compile the model
model = Model(inputs=[text_input, keyword_input], outputs=output)
model.compile(loss='binary_crossentropy', optimizer=Adam(learning_rate=5e-5), metrics=['accuracy'])

# Callbacks: Early Stopping + Learning Rate Adjustment
reduce_lr = ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=1, min_lr=1e-6, verbose=1)
early_stopping = EarlyStopping(monitor="val_loss", patience=3, restore_best_weights=True)

X_extra_feature = data['keyword_score_scaled'].values.reshape(-1, 1)

# Train the model
history = model.fit(
    {"text_input": X_train_pad, "keyword_input": X_extra_feature[:len(X_train_pad)]},
    y_train,
    validation_data=(
        {"text_input": X_val_pad, "keyword_input": X_extra_feature[len(X_train_pad):len(X_train_pad)+len(X_val_pad)]},
        y_val
    ),
    epochs=25,
    batch_size=32,
    class_weight=class_weights_dict,
    callbacks=[reduce_lr, early_stopping],
    verbose=1,
    shuffle=False
)

# Evaluate the model
y_pred_test = (model.predict({"text_input": X_test_pad, "keyword_input": X_extra_feature[len(X_train_pad)+len(X_val_pad):]}) > 0.5).astype("int32")

# Compute and print final accuracy
final_accuracy = accuracy_score(y_test, y_pred_test)
print(f"\nFinal Model Accuracy on Test Set: {final_accuracy:.4f}")

#save the model
model.save("model.h5")
