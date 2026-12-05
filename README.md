# StockWise

A full-stack inventory workspace for managing a small catalog. Receive a delivery or issue stock from a product row and see inventory value, stock health and the restock queue update together.
## 📸 Application Screenshot

### Inventory Overview

![StockWise Dashboard](screenshots/overview.png)

## Run the demo in VS Code

1. Extract the ZIP. In VS Code, choose **File → Open Folder** and select **StockWise**, the folder containing both `pom.xml` and `mvnw.cmd`.
2. Install a **Java 21 JDK** and check `java -version`. Open **Terminal → New Terminal**.
3. On Windows run `.\mvnw.cmd spring-boot:run`. On macOS or Linux run `./mvnw spring-boot:run`. The first build downloads Maven and the project dependencies.
4. When the terminal shows **Started SmartinventoryApplication**, open **http://localhost:8081**. Keep the terminal running. Press Ctrl+C to stop.

The default demo uses an in-memory H2 database with 12 stationery products. Changes last until the app stops. Port 8081 lets StockWise run beside CareerTrack on port 8080. Set the PORT environment variable to choose another port.

## Use MySQL for persistent data

In MySQL Workbench, execute the following once, or use your existing smart_inventory schema.

~~~sql
CREATE DATABASE IF NOT EXISTS smart_inventory;
~~~

In the project folder, open a Windows **Command Prompt** terminal and run the commands below. Replace the password placeholder with your local MySQL password. Use an account with permission to create and update tables in this schema.

~~~bat
set "DB_USERNAME=root"
set "DB_PASSWORD=your-local-password"
set "SPRING_PROFILES_ACTIVE=mysql"
.\mvnw.cmd spring-boot:run
~~~

In PowerShell the equivalent settings use `$env:DB_USERNAME='root'`, `$env:DB_PASSWORD='your-local-password'` and `$env:SPRING_PROFILES_ACTIVE='mysql'`. Open the same localhost address and add your first product. StockWise stores records in `stockwise_products` and does not import older product tables. Demo data is only loaded under the demo profile. To return to demo mode, stop the app and start it from a fresh terminal.

## Three-minute interview demo

1. Open **Overview**. The stock health bar shows the share of catalog products in each stock state. Inventory value sums quantity × unit price in INR.
2. Open **Restock queue**. Choose **Adjust** beside Canvas pencil pouch and receive 12 units. Its balance goes from 0 to 12, above its reorder level of 8, so it leaves the queue.
3. Search for its SKU, **ORG-004**, in **Product catalog**. Issue more units than are on hand to demonstrate the server-side check. Edit the unit price and verify the revised inventory value on Overview.
4. Add a new product, filter by its category, edit it, then delete it from the edit dialog. Refresh the page to show that the UI reads database records through the API.

## Architecture

The browser uses HTML, CSS and vanilla JavaScript served by Spring Boot. Fetch requests go to InventoryController, then InventoryService validates business rules inside a transaction. ProductRepository uses Spring Data JPA to read and write the database. Catalog search, filters and pagination run in the browser over the loaded inventory.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/products | List products |
| POST | /api/products | Create a product, return 201 |
| PUT | /api/products/{id} | Replace editable fields using the current version |
| POST | /api/products/{id}/adjustments | Apply a signed delta using the current version |
| DELETE | /api/products/{id}?version=0 | Delete using the actual current version |

Create payload example:

~~~json
{"sku":"DSK-021","name":"Monitor stand","category":"Desk accessories","quantity":12,"reorderLevel":4,"unitPrice":1499.00}
~~~

A stock adjustment accepts, for example, `{"delta":-2,"version":0}`. Use the version returned by the most recent GET or successful write. Stale updates and duplicate SKUs return 409. Validation and adjustments outside the allowed quantity range return 400. A quantity of zero is out of stock. Positive quantities at or below the reorder level are low stock.

## Build and test

On Windows run `.\mvnw.cmd clean verify` (macOS/Linux: `./mvnw clean verify`). Then use `java -jar target/smartinventory-0.0.1-SNAPSHOT.jar` to launch the packaged application. The integration test checks SKU normalization, stock adjustment, stale-write rejection, negative-stock prevention and deletion in H2.

## Publish to GitHub

Create an empty GitHub repository named **stockwise-inventory**. In the extracted project folder run:

~~~bash
git init
git add .
git commit -m "Build StockWise full-stack inventory workspace"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/stockwise-inventory.git
git push -u origin main
~~~

Replace YOUR-USERNAME with your account name. The dashboard screenshot is included under docs. The project is a local single-workspace portfolio app with no sign-in.

## Résumé bullet

Built StockWise, a Java 21 and Spring Boot inventory application with a responsive JavaScript dashboard, MySQL persistence, stock adjustments, reorder alerts and optimistic locking to prevent lost updates.
