-- ============================================================
-- CLYPSE — Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS clypse
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE clypse;

-- ------------------------------------------------------------
-- users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(191) NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- movies
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  release_date DATE,
  rating DECIMAL(3,1) DEFAULT 0.0,
  runtime INT DEFAULT 0,
  poster_url VARCHAR(500),
  backdrop_url VARCHAR(500),
  genre VARCHAR(255),
  director VARCHAR(150),
  `cast` TEXT,
  popularity INT DEFAULT 0,
  is_trending TINYINT(1) DEFAULT 0,
  is_featured TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_movies_title (title),
  INDEX idx_movies_genre (genre(100)),
  INDEX idx_movies_release_date (release_date)
) ENGINE=InnoDB;

-- Full text search support for the search endpoint
ALTER TABLE movies ADD FULLTEXT INDEX ft_movies_search (title, description, director, `cast`);

-- ------------------------------------------------------------
-- favorites
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  movie_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_movie FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  UNIQUE KEY uq_favorites_user_movie (user_id, movie_id),
  INDEX idx_favorites_user (user_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- watchlist
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS watchlist (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  movie_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_watchlist_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_watchlist_movie FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  UNIQUE KEY uq_watchlist_user_movie (user_id, movie_id),
  INDEX idx_watchlist_user (user_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- reviews
-- One review per user per movie (unique pair). Re-running this
-- file on an existing database only creates the table if it is missing.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  movie_id INT NOT NULL,
  rating TINYINT NOT NULL,
  body VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_movie FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 10),
  UNIQUE KEY uq_reviews_user_movie (user_id, movie_id),
  INDEX idx_reviews_movie (movie_id)
) ENGINE=InnoDB;
