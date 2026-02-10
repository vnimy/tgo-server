#!/bin/bash

docker build -t ccr.ccs.tencentyun.com/vnimy/tgo-server:latest .
docker push ccr.ccs.tencentyun.com/vnimy/tgo-server:latest