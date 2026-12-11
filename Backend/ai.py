import numpy as np
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.sequence import pad_sequences
import pickle
import os
import sys

# Load model and tokenizer
model = load_model("updated_model.keras")
with open("tokenizer.pkl", "rb") as f:
    tokenizer = pickle.load(f)

# Parameters
max_len = 150

# Function to evaluate a single review
def evaluate_review(review, rating):
    # Preprocess the review
    seq = tokenizer.texts_to_sequences([review])  # Tokenize the review
    padded_seq = pad_sequences(seq, maxlen=max_len, padding="post")  # Pad the sequence

    # Prepare the rating input
    rating_input = np.array([[rating]])  # Reshape rating to match model input

    # Predict using the model
    pred_prob = model.predict({"text_input": padded_seq, "rating_input": rating_input})[0][0]

    return pred_prob

# Example usage
if __name__ == "__main__":
    # get the review and rating from command line arguments
    if len(sys.argv) > 1:
        review = sys.argv[1]
        rating = int(sys.argv[2]) if len(sys.argv) > 2 else 3
    else:
        print("Please provide an input value.")
        sys.exit()

    # Save the current stdout so we can restore it later
    original_stdout = sys.stdout
    # suppress print statements so tensorflow doesn't print unnecessary output
    sys.stdout = open(os.devnull, 'w')

    # Evaluate the review
    result = evaluate_review(review, rating)
    # Restore the original stdout so the result can be printed and be returned
    sys.stdout = original_stdout
    # Print the result to the console which will be captured by the calling process
    print(result)