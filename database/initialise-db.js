const data = [
    { "username": "Smith", "password": "$2a$12$2EtyKL1sVdeuVMrq9YPkAO3DCHkGmPBErO8u8Bqc6BFvtS4azibse" },
    { "username": "Jones", "password": "$2a$12$R2xwWlDFmbq6UdwvjNQdnOhZL7y1MZdIx98CDLIFyt6TTfIz5bCuW" },
    { "username": "Allen", "password": "$2a$12$BYNXc/rZSFhLG3/3Psyaceq3N85F7x3THwl3RkYbzceEKtyw8bUlS" }
];
db = db.getSiblingDB('users')
db.users.insertMany(data);
