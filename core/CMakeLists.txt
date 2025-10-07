cmake_minimum_required(VERSION 3.20)
project(trading-engine)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_FLAGS "${CMAKE_CXX_FLAGS} -O3 -march=native -Wall -Wextra")

include_directories(include)

add_executable(trading-engine
    src/main.cpp
    src/execution_engine.cpp
    src/order_manager.cpp
)

target_link_libraries(trading-engine
    pthread
)