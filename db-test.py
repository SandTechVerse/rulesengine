import psycopg2

# --- Your Connection Details ---
DB_HOST = "localhost"
DB_PORT = "5432"
DB_NAME = "postgres"
DB_USER = "postgres"
DB_PASS = "123"
# -------------------------------

def run_db_operations():
    """Connects to the DB, creates a table, inserts data, and retrieves it."""
    conn = None
    try:
        # Establish the connection using keyword arguments
        conn = psycopg2.connect(
            host=DB_HOST,
            port=DB_PORT,
            dbname=DB_NAME,
            user=DB_USER,
            password=DB_PASS
        )
        # Create a cursor object to execute SQL commands
        cur = conn.cursor()

        print("Connection successful! Executing sample queries...")

        # 1. Create a table (if it doesn't exist)
        create_table_query = """
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100),
            email VARCHAR(100)
        );
        """
        cur.execute(create_table_query)
        print("Table 'users' ensured to exist.")
        
        # 2. Insert a new record
        insert_query = """
        INSERT INTO users (name, email) VALUES (%s, %s);
        """
        user_data = ('John Doe', 'john.doe@example.com')
        cur.execute(insert_query, user_data)
        conn.commit() # Commit the transaction to save changes
        print(f"Inserted user: {user_data}")

        # 3. Select all records to verify
        select_query = "SELECT * FROM users;"
        cur.execute(select_query)
        records = cur.fetchall()
        
        print("\nCurrent users in the table:")
        for row in records:
            print(f"ID: {row[0]}, Name: {row[1]}, Email: {row[2]}")

        # Close the cursor and connection
        cur.close()

    except Exception as e:
        print(f"\nAn error occurred: {e}")
        # Roll back changes if an error occurs
        if conn:
            conn.rollback()

    finally:
        if conn:
            conn.close()
            print("\nDatabase connection closed.")

if __name__ == "__main__":
    run_db_operations()
