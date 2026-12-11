#!/bin/bash
apt-get update && apt-get install -y python3 python3-pip python3-venv
python3 -m venv python-env
source python-env/bin/activate
python3 -m pip install tensorflow

