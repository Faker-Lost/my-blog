---
title: C++ Primer Plus 学习笔记 - 第10章 对象和类
date: 2026-02-26
excerpt: 系统掌握 C++ 类与对象：抽象与封装、构造函数和析构函数、const 成员函数、this 指针、对象数组、类作用域与抽象数据类型（ADT）设计。
tags:
  - C++
  - C++ Primer Plus
  - 学习笔记
  - 教程
series: C++ Primer Plus
seriesOrder: 11
---

## 本章概览

**Why This Matters**: 第9章解决了“变量和内存在哪里”的问题，第10章开始解决“如何组织复杂业务模型”的问题。类是 C++ 面向对象设计的基础，决定了代码是否可扩展、是否易维护。

**前置知识**: 建议先掌握第7章（函数）和第9章（作用域/存储期），否则在成员函数、`const` 修饰、对象生命周期上会容易混淆。

**核心目标**：

- 理解程序式编程与面向对象编程的差异
- 掌握类的声明、实现与对象创建方式
- 理解构造函数、析构函数、成员初始化列表
- 掌握 `const` 成员函数和 `this` 指针
- 理解对象数组与类作用域规则
- 能用类实现一个可复用的 ADT（栈）

```text
# 文件路径：notes/chapter10-knowledge-map.txt
第10章知识体系：对象和类
├── OOP 基础
│   ├── 抽象（Abstraction）
│   ├── 封装（Encapsulation）
│   └── 数据隐藏（Data Hiding）
│
├── 类的核心机制
│   ├── 类声明与实现分离
│   ├── public/private 访问控制
│   ├── 构造函数/析构函数
│   ├── const 成员函数
│   └── this 指针
│
├── 使用与组织
│   ├── 对象数组
│   ├── 类作用域（常量/枚举/静态成员）
│   └── ADT 设计（Stack）
│
└── 工程实践
    ├── KISS：接口最小化
    ├── YAGNI：不过度预留功能
    ├── SOLID：单一职责 + 依赖抽象
    └── DRY：重复逻辑收敛为成员方法
```

---

## 一、基础知识讲解 (Core Concepts)

### 1.1 程序式编程 vs 面向对象编程

程序式编程强调”步骤”；面向对象编程强调”对象职责 + 对象协作”。

| 维度 | 程序式编程 | 面向对象编程 |
|------|-----------|-------------|
| 核心 | 函数 + 数据 | 类 + 对象 |
| 数据 | 暴露在外部，可被任意函数修改 | 封装在类中，受访问控制保护 |
| 设计思路 | 自顶向下，分解步骤 | 自底向上，抽象对象 |
| 扩展方式 | 添加新函数 | 添加新类或继承扩展 |
| 典型代表 | C 语言 | C++、Java、Python |

**OOP 三大特性**：

``` text
┌─────────────────────────────────────────────────────────┐
│                    OOP 三大特性                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  抽象（Abstraction）                                    │
│  ─────────────────                                      │
│  关注”是什么”，隐藏”怎么做”                              │
│  例如：std::stack 只关心 push/pop，不关心底层是数组      │
│  还是链表实现                                            │
│                                                         │
│  封装（Encapsulation）                                  │
│  ─────────────────                                      │
│  把数据+行为打包成一个类                                │
│  通过 public/private 控制外部访问                        │
│                                                         │
│  数据隐藏（Data Hiding）                                 │
│  ─────────────────                                      │
│  私有成员不能从类外部直接访问                            │
│  只能通过公开的接口（成员函数）操作                     │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

**KISS**：初学阶段优先让一个类只表达一个清晰概念，例如”银行账户””栈”。

---

### 1.2 抽象与类：把“数据 + 行为”封装成类型

类是用户自定义类型，用来表达业务抽象。

```cpp
// 文件路径：examples/ch10/account.h
#ifndef ACCOUNT_H
#define ACCOUNT_H

#include <string>

class Account {
public:
    // 构造函数：创建对象时建立有效初始状态
    Account(const std::string& owner, double balance);

    // const 成员函数：承诺不修改对象状态
    std::string owner() const;
    double balance() const;

    bool deposit(double amount);
    bool withdraw(double amount);

private:
    std::string owner_;
    double balance_;
};

#endif
```

```cpp
// 文件路径：examples/ch10/account.cpp
#include "account.h"

Account::Account(const std::string& owner, double balance)
    : owner_(owner), balance_(balance >= 0.0 ? balance : 0.0) {}

std::string Account::owner() const {
    return owner_;
}

double Account::balance() const {
    return balance_;
}

bool Account::deposit(double amount) {
    if (amount <= 0.0) {
        return false;  // 防御式校验：拒绝非法入参
    }
    balance_ += amount;
    return true;
}

bool Account::withdraw(double amount) {
    if (amount <= 0.0 || amount > balance_) {
        return false;  // 防御式校验：避免透支或非法值
    }
    balance_ -= amount;
    return true;
}
```

```cpp
// 文件路径：examples/ch10/main_account.cpp
#include <iostream>
#include "account.h"

int main() {
    Account acct("Alice", 1000.0);
    acct.deposit(200.0);
    acct.withdraw(150.0);

    std::cout << acct.owner() << " -> " << acct.balance() << '\n';
    return 0;
}
```

**SOLID - 单一职责**：`Account` 只负责账户状态和规则，不承担 UI、数据库等职责。  
**DRY**：余额变更逻辑统一在成员函数中，不在外部重复写校验。

---

### 1.3 构造函数与析构函数

#### 1.3.1 构造函数：对象诞生时建立不变量

构造函数没有返回类型，名字与类名相同。推荐优先使用**成员初始化列表**。

**构造函数的分类**：

| 类型 | 说明 | 调用场景 |
|------|------|----------|
| 默认构造函数 | 无参或所有参数有默认值 | `Player p;` |
| 带参构造函数 | 需要传入参数 | `Player p("Alice", 10);` |
| 拷贝构造函数 | 复制另一个对象 | `Player p2(p1);` |
| 移动构造函数 | 接管临时对象资源 | `Player p3(std::move(p2));` |

```cpp
// 完整示例 - 可直接编译运行
// 文件名：constructor_types.cpp
#include <iostream>
#include <string>

class Player {
public:
    // 默认构造函数
    Player() : name_("Unknown"), level_(1) {
        std::cout << "默认构造: " << name_ << std::endl;
    }

    // 带参构造函数
    Player(std::string name, int level)
        : name_(name.empty() ? "Unknown" : name)
        , level_(level > 0 ? level : 1) {
        std::cout << "带参构造: " << name_ << ", Lv." << level_ << std::endl;
    }

    // 拷贝构造函数
    Player(const Player& other)
        : name_(other.name_), level_(other.level_) {
        std::cout << "拷贝构造: " << name_ << std::endl;
    }

    // 移动构造函数
    Player(Player&& other) noexcept
        : name_(std::move(other.name_)), level_(other.level_) {
        std::cout << "移动构造: " << name_ << std::endl;
    }

    void print() const {
        std::cout << name_ << ", Lv." << level_ << std::endl;
    }

private:
    std::string name_;
    int level_;
};

int main() {
    Player p1;                    // 默认构造
    Player p2("Alice", 10);       // 带参构造
    Player p3(p2);               // 拷贝构造
    Player p4(std::move(p3));    // 移动构造

    p1.print();
    p2.print();
    return 0;
}
```

**为什么需要默认构造函数？**

当创建对象数组时，每个元素需要被默认构造：

```cpp
// 完整示例 - 可直接编译运行
// 文件名：default_ctor.cpp
#include <iostream>
#include <string>

class Item {
public:
    Item() : name_("N/A"), price_(0.0) {
        std::cout << "默认构造: " << name_ << std::endl;
    }

    Item(std::string name, double price) : name_(name), price_(price) {}

    void print() const {
        std::cout << name_ << ": " << price_ << std::endl;
    }

private:
    std::string name_;
    double price_;
};

int main() {
    // 方式1：先定义再赋值（需要默认构造）
    Item items[3];  // 3个元素都用默认构造
    items[0] = Item("Book", 39.9);

    // 方式2：初始化列表（不需要默认构造）
    Item goods[3] = {
        Item("Book", 39.9),
        Item("Pen", 5.5),
        Item("Bag", 120.0)
    };

    return 0;
}
```

```cpp
// 文件路径：examples/ch10/player.h
#ifndef PLAYER_H
#define PLAYER_H

#include <string>

class Player {
public:
    Player();  // 默认构造
    Player(std::string name, int level);
    ~Player(); // 析构

    std::string name() const;
    int level() const;
    void levelUp();

private:
    std::string name_;
    int level_;
};

#endif
```

```cpp
// 文件路径：examples/ch10/player.cpp
#include "player.h"

Player::Player() : name_("Unknown"), level_(1) {}

Player::Player(std::string name, int level)
    : name_(name.empty() ? "Unknown" : name), level_(level > 0 ? level : 1) {}

Player::~Player() {
    // 当前类无手动资源；保留析构用于演示生命周期
}

std::string Player::name() const {
    return name_;
}

int Player::level() const {
    return level_;
}

void Player::levelUp() {
    ++level_;
}
```

#### 1.3.2 析构函数：对象离开作用域时释放资源

当对象生命周期结束，析构函数自动调用。资源管理建议遵循 RAII：在构造函数中“拿资源”，在析构函数中“还资源”。

---

### 1.4 const 成员函数与 this 指针

`const` 成员函数承诺不修改对象状态，`this` 在该函数内类型会变成 `const ClassName*`。
这也是”只读接口”成立的语言基础。

**this 指针的本质**：

``` text
┌────────────────────────────────────────────────────────────┐
│                    this 指针工作原理                       │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  class Player {                                           │
│      void levelUp();   // 编译器转换为 void levelUp(Player* this);  │
│      void print() const;  // 编译器转换为 void print(const Player* this);  │
│  };                                                       │
│                                                            │
│  Player p;                                                │
│  p.levelUp();                                            │
│                                                            │
│  实际调用：                                               │
│  Player::levelUp(&p);   // 传入对象地址                   │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

**const 成员函数的双重含义**：

1. 承诺不修改对象状态
2. `this` 指针变成 `const ClassName*`

```cpp
// 完整示例 - 可直接编译运行
// 文件名：const_this.cpp
#include <iostream>
#include <string>

class Counter {
public:
    explicit Counter(int value = 0) : value_(value) {}

    // 非 const 成员函数：可以修改对象
    Counter& increment() {
        ++value_;
        return *this;  // 返回当前对象，支持链式调用
    }

    // const 成员函数：不能修改对象
    int value() const {
        // const 函数中 this 类型是 const Counter*
        return this->value_;
    }

    // mutable 成员：即使在 const 函数中也可修改
    void reset() const {
        // value_ = 0;       // 错误：不能修改
        visitCount_ = 0;     // 正确：mutable 可以修改
    }

private:
    int value_;
    mutable int visitCount_ = 0;  // mutable 成员
};

int main() {
    Counter c(1);
    c.increment().increment();  // 链式调用
    std::cout << c.value() << '\n';  // 3
    return 0;
}
```

```cpp
// 文件路径：examples/ch10/counter.cpp
#include <iostream>

class Counter {
public:
    explicit Counter(int value = 0) : value_(value) {}

    Counter& increment() {
        ++value_;
        return *this;  // 返回当前对象，支持链式调用
    }

    int value() const {
        // const 函数中 this 类型是 const Counter*
        return this->value_;
    }

private:
    int value_;
};

int main() {
    Counter c(1);
    c.increment().increment();
    std::cout << c.value() << '\n';  // 3
    return 0;
}
```

**KISS**：查询方法都加 `const`，修改方法不加，接口语义清晰。

---

### 1.5 对象数组（An Array of Objects）

对象数组会批量调用构造函数与析构函数。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：object_array.cpp
#include <iostream>
#include <string>

class Item {
public:
    Item() : name_("N/A"), price_(0.0) {
        std::cout << "默认构造: " << name_ << std::endl;
    }

    Item(std::string name, double price) : name_(name), price_(price) {
        std::cout << "带参构造: " << name_ << std::endl;
    }

    ~Item() {
        std::cout << "析构: " << name_ << std::endl;
    }

    void print() const {
        std::cout << name_ << ": " << price_ << '\n';
    }

private:
    std::string name_;
    double price_;
};

int main() {
    std::cout << "--- 创建对象数组 ---" << std::endl;
    Item items[3] = {
        Item("Book", 39.9),
        Item("Pen", 5.5),
        Item("Bag", 120.0)
    };

    std::cout << "--- 遍历输出 ---" << std::endl;
    for (const Item& item : items) {
        item.print();
    }

    std::cout << "--- 数组销毁 ---" << std::endl;
    return 0;
}
```

**对象数组初始化方式对比**：

| 方式 | 示例 | 是否需要默认构造 |
|------|------|-----------------|
| 逐个初始化 | `Item items[3] = {Item("A",1), Item("B",2)};` | 否 |
| 部分初始化 | `Item items[3] = {Item("A",1)};` | 是（其余元素） |
| 完全默认 | `Item items[3];` | 是 |

---

### 1.6 类作用域（Class Scope）

类有自己的作用域，可定义静态成员、枚举、类型别名等。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：class_scope.cpp
#include <iostream>

class Config {
public:
    // 静态成员：类级别共享
    static const int kMaxUsers = 100;  // C++17 内联静态变量
    static int onlineUsers();           // 静态成员函数
    static void setOnlineUsers(int n);

    // 枚举：类内类型
    enum Level {
        BASIC = 1,
        PRO = 2,
        ENTERPRISE = 3
    };

    // 类型别名：隐藏实现细节
    using IdType = unsigned long;

private:
    static int onlineUsers_;  // 静态数据成员类外定义
};

// 静态数据成员必须在类外定义（除非是 inline static）
int Config::onlineUsers_ = 0;

int Config::onlineUsers() {
    return onlineUsers_;
}

void Config::setOnlineUsers(int n) {
    onlineUsers_ = (n < 0) ? 0 : n;
}

int main() {
    Config::setOnlineUsers(42);

    // 访问静态成员
    std::cout << "max=" << Config::kMaxUsers << std::endl;
    std::cout << "online=" << Config::onlineUsers() << std::endl;

    // 访问枚举
    std::cout << "level=" << Config::PRO << std::endl;
    Config::Level lv = Config::BASIC;
    std::cout << "level=" << lv << std::endl;

    // 使用类型别名
    Config::IdType userId = 1000;
    std::cout << "userId=" << userId << std::endl;

    return 0;
}
```

**类作用域 vs 全局作用域**：

| 特性 | 类作用域 | 全局作用域 |
|------|----------|-----------|
| 访问方式 | `Class::member` 或对象`.member` | 直接使用或 `::name` |
| 可见性 | 类的内部 | 整个文件/项目 |
| 成员共享 | static 成员被所有对象共享 | 全局变量全局共享 |

---

### 1.7 抽象数据类型（ADT）实战：实现一个栈

ADT 关注“做什么”，而不是“怎么存”。  
以栈为例，对外只暴露 `push/pop/isEmpty/isFull`，内部存储细节隐藏。

```cpp
// 文件路径：examples/ch10/simple_stack.h
#ifndef SIMPLE_STACK_H
#define SIMPLE_STACK_H

class SimpleStack {
public:
    static const int kCapacity = 10;

    SimpleStack();

    bool push(int value);
    bool pop(int& outValue);
    bool isEmpty() const;
    bool isFull() const;
    int size() const;

private:
    int data_[kCapacity];
    int top_;  // 指向下一个可写位置
};

#endif
```

```cpp
// 文件路径：examples/ch10/simple_stack.cpp
#include "simple_stack.h"

SimpleStack::SimpleStack() : data_{0}, top_(0) {}

bool SimpleStack::push(int value) {
    if (isFull()) {
        return false;
    }
    data_[top_++] = value;
    return true;
}

bool SimpleStack::pop(int& outValue) {
    if (isEmpty()) {
        return false;
    }
    outValue = data_[--top_];
    return true;
}

bool SimpleStack::isEmpty() const {
    return top_ == 0;
}

bool SimpleStack::isFull() const {
    return top_ == kCapacity;
}

int SimpleStack::size() const {
    return top_;
}
```

```cpp
// 文件路径：examples/ch10/main_stack.cpp
#include <iostream>
#include "simple_stack.h"

int main() {
    SimpleStack st;
    st.push(10);
    st.push(20);
    st.push(30);

    int value = 0;
    while (st.pop(value)) {
        std::cout << value << '\n';  // 30, 20, 10
    }
    return 0;
}
```

**YAGNI**：当前只实现 `int` 栈和固定容量，先满足学习目标，不提前做泛型/动态扩容。  
**SOLID - 接口隔离**：调用方只依赖栈接口，不依赖内部数组实现。

---

## 二、进阶应用 (Modern C++ Practice)

### 2.1 传统写法 vs 现代写法

| 场景 | 传统写法 | 现代建议 |
|------|----------|----------|
| 对象数组 | `T arr[N]` | `std::array<T, N>` 或 `std::vector<T>` |
| 资源释放 | 手写 `new/delete` | RAII + 智能指针 |
| 单参构造 | 隐式转换风险 | `explicit` 防误转换 |
| 成员初始化 | 构造函数体赋值 | 成员初始化列表 |
| 常量定义 | `#define` 宏 | `static const` 或 `constexpr` |
| 默认构造 | 手写空构造 | 类内默认成员初始化 |

```cpp
// 现代 C++ 类设计示例
// 文件名：modern_class.cpp
#include <iostream>
#include <string>
#include <vector>
#include <memory>

class ModernPlayer {
public:
    // 类内默认成员初始化（C++11）
    ModernPlayer() = default;  // 显式要求默认构造

    explicit ModernPlayer(std::string name)
        : name_(std::move(name)), level_(1) {}

    // 智能指针管理资源
    void setWeapon(std::shared_ptr<std::string> weapon) {
        weapon_ = std::move(weapon);
    }

    // 移动语义
    ModernPlayer(ModernPlayer&&) = default;
    ModernPlayer& operator=(ModernPlayer&&) = default;

    // 打印信息
    void print() const {
        std::cout << name_ << ", Lv." << level_;
        if (weapon_) {
            std::cout << ", weapon: " << *weapon_;
        }
        std::cout << std::endl;
    }

private:
    std::string name_;
    int level_ = 1;  // 类内默认初始化
    std::shared_ptr<std::string> weapon_;
};

int main() {
    ModernPlayer p1("Alice");
    p1.setWeapon(std::make_shared<std::string>("Sword"));
    p1.print();

    ModernPlayer p2(p1);  // 拷贝
    p2.print();

    return 0;
}
```

---

### 2.2 Rule of Zero：优先不手写析构/拷贝

如果类只组合标准库类型（`std::string`、`std::vector` 等），通常不需要手写析构函数。

```cpp
// 文件路径：examples/ch10/rule_of_zero.cpp
#include <string>
#include <utility>
#include <vector>

class Team {
public:
    Team(std::string name, std::vector<std::string> members)
        : name_(std::move(name)), members_(std::move(members)) {}

private:
    std::string name_;
    std::vector<std::string> members_;
};
```

**KISS + DRY**：把资源管理交给标准库，减少重复、降低 Bug 面积。

---

### 2.3 用 explicit 防止隐式转换

```cpp
// 文件路径：examples/ch10/explicit_ctor.cpp
#include <iostream>

class Meter {
public:
    explicit Meter(double value) : value_(value) {}
    double value() const { return value_; }

private:
    double value_;
};

int main() {
    Meter m1(1.5);         // OK
    // Meter m2 = 1.5;     // 禁止隐式转换
    std::cout << m1.value() << '\n';
    return 0;
}
```

---

### 2.4 构造顺序与初始化列表顺序

成员**实际初始化顺序**由“声明顺序”决定，不由初始化列表书写顺序决定。

```cpp
// 文件路径：examples/ch10/init_order.cpp
#include <iostream>

class Demo {
public:
    Demo() : b_(10), a_(b_) {}

    void print() const {
        std::cout << "a=" << a_ << ", b=" << b_ << '\n';
    }

private:
    int a_;
    int b_;
};

int main() {
    Demo d;
    d.print();  // a 的初始化依赖声明顺序，易踩坑
    return 0;
}
```

**工程建议**：初始化列表的书写顺序与成员声明顺序保持一致。

---

## 三、工程陷阱与避坑指南 (Engineering Pitfalls)

### 3.1 成员未初始化

**现象**：对象状态随机，运行结果不稳定。
**原因**：构造函数漏初始化。
**解决方案**：所有成员在初始化列表或类内默认值中初始化。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：pitfall_uninit.cpp
#include <iostream>

class Bad {
public:
    Bad() {}  // x_ 未初始化，是随机值
    void print() const { std::cout << "x_ = " << x_ << std::endl; }
private:
    int x_;  // 未初始化！
};

class Good {
public:
    Good() : x_(0) {}  // 初始化列表
    void print() const { std::cout << "x_ = " << x_ << std::endl; }
private:
    int x_ = 0;  // 类内默认初始化（C++11）
};

int main() {
    Bad b;
    b.print();  // 输出随机值！

    Good g;
    g.print();  // 输出 0
    return 0;
}
```

---

### 3.2 忘记给查询函数加 const

**现象**：`const` 对象无法调用 getter。
**原因**：成员函数签名缺少 `const`。
**解决方案**：只读方法统一加 `const`。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：pitfall_const.cpp
#include <iostream>
#include <string>

class User {
public:
    User(const std::string& name) : name_(name) {}

    // 正确：只读方法加 const
    const std::string& name() const { return name_; }
    int id() const { return id_; }

private:
    std::string name_;
    int id_ = 0;
};

void printUser(const User& u) {
    // const 对象只能调用 const 成员函数
    std::cout << u.name() << std::endl;
}

int main() {
    User u("Alice");
    printUser(u);
    return 0;
}
```

---

### 3.3 构造函数体赋值替代初始化列表

**现象**：性能差或逻辑不完整（`const`/引用成员无法赋值）。
**原因**：先默认构造，再赋值。
**解决方案**：优先成员初始化列表。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：pitfall_init_list.cpp
#include <iostream>
#include <string>

class Good {
public:
    // 推荐：初始化列表
    Good(int x, const std::string& s) : x_(x), s_(s) {}
    void print() const { std::cout << "x=" << x_ << ", s=" << s_ << std::endl; }
private:
    const int x_;       // const 成员必须在初始化列表初始化
    std::string s_;
};

int main() {
    Good g(10, "hello");
    g.print();
    return 0;
}
```

---

### 3.4 对象数组依赖默认构造函数

**现象**：`T arr[N];` 编译失败。
**原因**：类没有默认构造函数。
**解决方案**：提供默认构造，或在创建时显式初始化每个元素。

---

### 3.5 静态数据成员只声明不定义

**现象**：链接错误（undefined reference/LNK2019）。
**原因**：类外缺少定义。
**解决方案**：在一个 `.cpp` 中提供定义（或使用 `inline static`）。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：pitfall_static.cpp
#include <iostream>

class A {
public:
    static int count;  // 声明
};

// 必须类外定义（传统方式）
int A::count = 0;

// C++17 可以使用 inline static
class B {
public:
    inline static int count = 0;  // 类内直接定义
};

int main() {
    A::count = 5;
    std::cout << "A::count = " << A::count << std::endl;

    B::count = 10;
    std::cout << "B::count = " << B::count << std::endl;
    return 0;
}
```

---

### 3.6 返回局部对象引用

**现象**：悬空引用，未定义行为。
**原因**：函数返回了已销毁对象的引用。
**解决方案**：返回值对象（编译器会优化），或返回长期有效对象引用。

```cpp
// 完整示例 - 可直接编译运行
// 文件名：pitfall_dangling_ref.cpp
#include <iostream>
#include <string>

// ✅ 正确：返回对象（编译器会优化 RVO）
std::string good() {
    std::string x = "hello";
    return x;
}

// ✅ 正确：返回静态对象引用
const std::string& better() {
    static std::string s = "hello";
    return s;
}

int main() {
    std::cout << good() << std::endl;
    std::cout << better() << std::endl;
    return 0;
}
```

---

## 四、面试高频考点 (Interview Focus)

### Q1: 类和结构体在 C++ 的区别是什么？

**答**：语义上几乎相同，核心差异是默认访问权限：`class` 默认 `private`，`struct` 默认 `public`。

---

### Q2: 构造函数为什么推荐初始化列表？

**答**：
1. 成员在进入构造函数体前就已初始化
2. 初始化列表更高效（直接构造，无需先默认构造再赋值）
3. 对 `const`/引用成员是必需的（只能在初始化列表初始化）

---

### Q3: `const` 成员函数改变了什么？

**答**：
1. 它让 `this` 变为指向常量对象的指针（`const ClassName*`）
2. 函数内不能修改非常量成员
3. 可以修改 `mutable` 成员

---

### Q4: `this` 指针是什么？

**答**：非静态成员函数的隐式对象参数地址，用于访问当前对象；静态成员函数没有 `this`。

---

### Q5: 什么时候会自动调用析构函数？

**答**：对象生命周期结束时：
- 离开局部作用域
- `delete` 动态分配的对象
- 程序结束时销毁静态对象
- 数组元素逐个销毁

---

### Q6: 为什么 ADT 设计强调隐藏实现？

**答**：降低耦合，调用方只依赖接口，内部可替换为数组/链表/`vector` 而不影响外部代码。

---

### Q7: 对象数组初始化有哪些注意点？

**答**：若不逐个显式初始化，元素会尝试默认构造，因此类需提供默认构造函数。

---

### Q8: 静态成员变量属于对象还是类？

**答**：属于类本身，所有对象共享同一份静态成员数据。

---

### Q9: 什么是 RAII？构造函数和析构函数在其中扮演什么角色？

**答**：RAII（Resource Acquisition Is Initialization）是一种资源管理方式：
- 资源获取即初始化：在构造函数中获取资源
- 资源释放即销毁：在析构函数中释放资源
- 确保资源始终被正确释放，避免泄漏

---

### Q10: `explicit` 关键字的作用是什么？

**答**：阻止隐式类型转换，防止意外的构造调用。例如：
```cpp
class Meter {
    explicit Meter(double value);  // 禁止 Meter m = 1.5;
};
```

---

## 五、总结与回顾 (Summary & Review)

### 核心记忆点

| 主题 | 关键点 |
|------|--------|
| OOP 基础 | 抽象、封装、数据隐藏是核心三大特性 |
| 类声明 | `class` 默认 private，`struct` 默认 public |
| 构造函数 | 初始化列表优先，注意默认构造的重要性 |
| 析构函数 | RAII 核心，资源释放的唯一入口 |
| const 成员函数 | 只读接口，this 指针变为 const 版本 |
| this 指针 | 指向当前对象，静态函数无此指针 |
| 类作用域 | 静态成员、枚举、类型别名 |
| ADT | 接口与实现分离，关注”做什么”而非”怎么做” |

### 类设计自检清单

- [ ] 类的每个成员是否都能在构造阶段进入”有效状态”？
- [ ] 查询函数是否正确标记为 `const`？
- [ ] 是否避免了不必要的隐式转换（使用 `explicit`）？
- [ ] 是否将内部实现细节隐藏在 `private` 中？
- [ ] 是否避免手工 `new/delete`，优先 RAII 容器/智能指针？
- [ ] 静态成员是否在类外正确定义（非 inline 情况）？
- [ ] 初始化列表顺序是否与成员声明顺序一致？

---

## 参考资料（在线）

- [InformIT - C++ Primer Plus 6th（Chapter 10 小节目录）](https://www.informit.com/store/c-plus-plus-primer-plus-9780321776402)
- [cppreference - Class declaration](https://en.cppreference.com/w/cpp/language/class)
- [cppreference - Access specifiers](https://en.cppreference.com/w/cpp/language/access)
- [cppreference - Constructors and member initializer lists](https://en.cppreference.com/w/cpp/language/initializer_list)
- [cppreference - Destructors](https://en.cppreference.com/w/cpp/language/destructor)
- [cppreference - The this pointer](https://en.cppreference.com/w/cpp/language/this)
- [cppreference - static members](https://en.cppreference.com/w/cpp/language/static)
- [cppreference - Non-static member functions（含 cv-qualified 成员函数）](https://en.cppreference.com/w/cpp/language/member_functions)
- [cppreference - explicit specifier](https://en.cppreference.com/w/cpp/language/explicit)
- [cppreference - std::stack](https://en.cppreference.com/w/cpp/container/stack)
- [C++ Core Guidelines - R.1 RAII](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rr-raii)

---

> **下一章预告**：第11章《使用类》将进入运算符重载、友元函数、自动类型转换等更深入的类设计主题。
